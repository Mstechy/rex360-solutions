import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Edit3, Trash2, Camera, DollarSign, Newspaper, Layout,
  Check, Loader, Image as ImageIcon, X, FileText, Eye, Menu, TrendingUp, LogOut, Activity, Users
} from 'lucide-react';
import JSZip from 'jszip';
import { supabase } from '../SupabaseClient';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import AnalyticsManagerPanel from '../components/AnalyticsManagerPanel.jsx';

// — HELPER: FAST IMAGE COMPRESSOR —
const compressImage = (file, maxWidth = 1600, maxHeight = 900) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The selected image could not be read.'));
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new window.Image();
      img.src = event.target.result;
      img.onload = () => {
        
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const scale = Math.min(1, maxWidth / width, maxHeight / height);
        if (scale < 1) {
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'medium';
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => {
          if (!blob) return reject(new Error('The image could not be optimized.'));
          resolve(new File([blob], `${file.name.replace(/\.[^/.]+$/, '')}.webp`, { type: 'image/webp' }));
        }, 'image/webp', 0.78);
      };
      img.onerror = () => reject(new Error('The selected file is not a valid image.'));
    };
  });
};

// 1. CLIENT REGISTRATION MANAGER - SPECIALIZED FOR VERIFICATION DOCUMENTS
const OrdersManager = ({ registrations, fetchData }) => {
  const [selectedClient, setSelectedClient] = useState(null);
  const [zipping, setZipping] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all'); // all, verified, pending, paid, unpaid
  const [paymentFilter, setPaymentFilter] = useState('all'); // all, paid, pending

  // Registrations created by older and newer checkout flows use different
  // keys. Supporting both prevents valid uploaded files from appearing empty.
  const getDocuments = (order) =>
    order.full_details?.uploaded_docs || order.full_details?.documents || {};

  // Check document completeness
  const getDocumentStatus = (order) => {
    const docs = getDocuments(order);
    const required = ['ID Card', 'Signature', 'Passport'];
    const uploaded = Object.keys(docs);
    const complete = required.every(doc => uploaded.includes(doc));
    return { complete, uploaded: uploaded.length, required: required.length };
  };

  // Filter registrations by document status AND payment status
  const filteredRegistrations = registrations.filter(reg => {
    // Document filter
    let docMatch = true;
    if (filterStatus === 'verified') docMatch = getDocumentStatus(reg).complete;
    if (filterStatus === 'pending') docMatch = !getDocumentStatus(reg).complete;
    
    // Payment filter
    let paymentMatch = true;
    if (paymentFilter === 'paid') paymentMatch = reg.payment_status === 'paid';
    if (paymentFilter === 'pending') paymentMatch = reg.payment_status !== 'paid';
    
    return docMatch && paymentMatch;
  });

  const serviceCounts = registrations.reduce((acc, reg) => {
    const service = reg.service_type || 'Unknown Service';
    acc[service] = (acc[service] || 0) + 1;
    return acc;
  }, {});

  const serviceCountEntries = Object.entries(serviceCounts).sort((a, b) => b[1] - a[1]);
  const totalServiceTypes = serviceCountEntries.length;
  const mostPopularService = serviceCountEntries[0]?.[0] || 'N/A';
  const mostPopularServiceCount = serviceCountEntries[0]?.[1] || 0;

  const downloadClientForm = async (client) => {
    const formData = client.full_details || {};

    // Create text file with form data
    let content = `REGISTRATION FORM - ${client.service_type}\n`;
    content += `=====================================\n\n`;
    content += `PAYMENT REFERENCE: ${client.paystack_ref}\n`;
    content += `PAYMENT STATUS: ${client.payment_status}\n`;
    content += `AMOUNT: ₦${parseInt(client.amount).toLocaleString()}\n`;
    content += `DATE: ${new Date(client.created_at).toLocaleDateString()}\n\n`;

    content += `PERSONAL INFORMATION:\n`;
    content += `---------------------\n`;
    content += `Surname: ${client.surname}\n`;
    content += `First Name: ${client.firstname}\n`;
    content += `Email: ${client.email || 'N/A'}\n`;
    content += `Phone: ${client.phone || 'N/A'}\n\n`;

    content += `BUSINESS DETAILS:\n`;
    content += `-----------------\n`;
    content += `Service Type: ${client.service_type}\n`;
    content += `Business Category: ${formData.business_category || 'N/A'}\n`;
    content += `Business Nature: ${formData.business_nature || 'N/A'}\n\n`;

    content += `ADDITIONAL FORM DATA:\n`;
    content += `---------------------\n`;
    Object.entries(formData).forEach(([key, value]) => {
      if (key !== 'uploaded_docs' && key !== 'business_category' && key !== 'business_nature') {
        const displayKey = key.replace(/[-_]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        content += `${displayKey}: ${value || 'N/A'}\n`;
      }
    });

    // Download as text file
    const blob = new Blob([content], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${client.surname}_${client.firstname}_Registration_Form.txt`;
    link.click();
  };

  // A spreadsheet is reliable for a full client list and does not hide records
  // inside a ZIP archive. Each row contains payment and submitted form data.
  const downloadAllRecordsAsCsv = () => {
    const value = (input) => {
      if (input === null || input === undefined || input === '') return 'N/A';
      return typeof input === 'object' ? JSON.stringify(input) : String(input);
    };
    const quote = (input) => `"${value(input).replaceAll('"', '""')}"`;
    const header = ['Registration ID', 'Date', 'Service', 'Surname', 'First name', 'Email', 'Phone', 'Amount (NGN)', 'Payment status', 'Payment reference', 'Submitted form details', 'Uploaded document links'];
    const rows = filteredRegistrations.map((reg) => [
      reg.id, reg.created_at, reg.service_type, reg.surname, reg.firstname,
      reg.email, reg.phone, reg.amount, reg.payment_status, reg.paystack_ref,
      Object.fromEntries(Object.entries(reg.full_details || {}).filter(([key]) => key !== 'uploaded_docs' && key !== 'documents')),
      getDocuments(reg)
    ].map(quote).join(','));
    const blob = new Blob([[header.map(quote).join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `REX360_Client_Records_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const downloadAllAsZip = async (order) => {
    setZipping(true);
    const zip = new JSZip();
    const folder = zip.folder(`${order.surname}_${order.firstname}_Verification`);

    const docs = getDocuments(order);
    const downloadPromises = [];

    Object.entries(docs).forEach(([docType, urls]) => {
      urls.forEach((url, index) => {
        const promise = fetch(url)
          .then(res => res.blob())
          .then(blob => {
            const extension = url.split('.').pop().split(/\#|\?/)[0] || 'jpg';
            folder.file(`${docType}_${index + 1}.${extension}`, blob);
          });
        downloadPromises.push(promise);
      });
    });

    try {
      await Promise.all(downloadPromises);
      const content = await zip.generateAsync({ type: "blob" });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `${order.surname}_${order.firstname}_VerificationDocs.zip`;
      link.click();
    } catch (err) {
      alert("Error creating ZIP: " + err.message);
    } finally {
      setZipping(false);
    }
  };

  const downloadAllFormsAsZip = async () => {
    setZipping(true);
    const zip = new JSZip();

    try {
      for (const reg of filteredRegistrations) {
        const formData = reg.full_details || {};
        const clientFolder = zip.folder(`${reg.surname}_${reg.firstname}_${reg.service_type.replace(/\s+/g, '_')}`);

        // Create text file with form data
        let content = `REGISTRATION FORM - ${reg.service_type}\n`;
        content += `=====================================\n\n`;
        content += `PAYMENT REFERENCE: ${reg.paystack_ref}\n`;
        content += `PAYMENT STATUS: ${reg.payment_status}\n`;
        content += `AMOUNT: ₦${parseInt(reg.amount).toLocaleString()}\n`;
        content += `DATE: ${new Date(reg.created_at).toLocaleDateString()}\n\n`;

        content += `PERSONAL INFORMATION:\n`;
        content += `---------------------\n`;
        content += `Surname: ${reg.surname}\n`;
        content += `First Name: ${reg.firstname}\n`;
        content += `Email: ${reg.email || 'N/A'}\n`;
        content += `Phone: ${reg.phone || 'N/A'}\n\n`;

        content += `BUSINESS DETAILS:\n`;
        content += `-----------------\n`;
        content += `Service Type: ${reg.service_type}\n`;
        content += `Business Category: ${formData.business_category || 'N/A'}\n`;
        content += `Business Nature: ${formData.business_nature || 'N/A'}\n\n`;

        content += `ADDITIONAL FORM DATA:\n`;
        content += `---------------------\n`;
        Object.entries(formData).forEach(([key, value]) => {
          if (key !== 'uploaded_docs' && key !== 'business_category' && key !== 'business_nature') {
            const displayKey = key.replace(/[-_]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
            content += `${displayKey}: ${value || 'N/A'}\n`;
          }
        });

        clientFolder.file(`Registration_Form.txt`, content);

        // Add uploaded documents
        const docs = getDocuments(reg);
        const downloadPromises = [];

        Object.entries(docs).forEach(([docType, urls]) => {
          if (Array.isArray(urls)) {
            urls.forEach((url, index) => {
              if (url && typeof url === 'string') {
                const promise = fetch(url)
                  .then(res => res.blob())
                  .then(blob => {
                    const extension = url.split('.').pop().split(/\#|\?/)[0] || 'jpg';
                    clientFolder.file(`${docType}_${index + 1}.${extension}`, blob);
                  })
                  .catch(err => console.error(`Failed to download ${docType}_${index + 1}:`, err));
                downloadPromises.push(promise);
              }
            });
          }
        });

        await Promise.all(downloadPromises);
      }

      const content = await zip.generateAsync({ type: "blob" });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `All_Registered_Forms_${new Date().toISOString().split('T')[0]}.zip`;
      link.click();
    } catch (err) {
      alert("Error creating forms ZIP: " + err.message);
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter Tabs - Documents */}
      <div>
        <p className="text-[10px] font-black text-slate-500 mb-2 uppercase">Filter by Documents</p>
        <div className="flex flex-wrap gap-2 bg-white p-4 rounded-xl border shadow-sm mb-4">
          <button onClick={() => setFilterStatus('all')} className={`px-3 md:px-4 py-2 rounded-lg font-bold text-xs transition-all ${filterStatus === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            All Clients ({registrations.length})
          </button>
          <button onClick={() => setFilterStatus('verified')} className={`px-3 md:px-4 py-2 rounded-lg font-bold text-xs transition-all ${filterStatus === 'verified' ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            ✓ Verified ({registrations.filter(r => getDocumentStatus(r).complete).length})
          </button>
          <button onClick={() => setFilterStatus('pending')} className={`px-3 md:px-4 py-2 rounded-lg font-bold text-xs transition-all ${filterStatus === 'pending' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            📄 Incomplete Docs ({registrations.filter(r => !getDocumentStatus(r).complete).length})
          </button>
        </div>
      </div>

      {/* Filter Tabs - Payment Status */}
      <div>
        <p className="text-[10px] font-black text-slate-500 mb-2 uppercase">Filter by Payment Status</p>
        <div className="flex flex-wrap gap-2 bg-white p-4 rounded-xl border shadow-sm mb-4">
          <button onClick={() => setPaymentFilter('all')} className={`px-3 md:px-4 py-2 rounded-lg font-bold text-xs transition-all ${paymentFilter === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            All ({registrations.length})
          </button>
          <button onClick={() => setPaymentFilter('paid')} className={`px-3 md:px-4 py-2 rounded-lg font-bold text-xs transition-all ${paymentFilter === 'paid' ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            ✅ Paid ({registrations.filter(r => r.payment_status === 'paid').length})
          </button>
          <button onClick={() => setPaymentFilter('pending')} className={`px-3 md:px-4 py-2 rounded-lg font-bold text-xs transition-all ${paymentFilter === 'pending' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            ⏳ Unpaid ({registrations.filter(r => r.payment_status !== 'paid').length})
          </button>
        </div>
      </div>

      {/* Service Interest Indicator */}
      <div className="grid gap-4 lg:grid-cols-3 mb-4">
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm">
          <p className="text-[10px] uppercase tracking-[0.25em] font-black text-slate-400">Service Interest</p>
          <p className="mt-3 text-2xl font-black text-slate-900">{registrations.length}</p>
          <p className="text-sm text-slate-500 mt-1">Total registrations across all services</p>
        </div>
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm">
          <p className="text-[10px] uppercase tracking-[0.25em] font-black text-slate-400">Top clicked service</p>
          <p className="mt-3 text-2xl font-black text-blue-600">{mostPopularService}</p>
          <p className="text-sm text-slate-500 mt-1">Selected {mostPopularServiceCount} time{mostPopularServiceCount === 1 ? '' : 's'}</p>
        </div>
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm">
          <p className="text-[10px] uppercase tracking-[0.25em] font-black text-slate-400">Service types</p>
          <p className="mt-3 text-2xl font-black text-slate-900">{totalServiceTypes}</p>
          <p className="text-sm text-slate-500 mt-1">Different services selected by users</p>
        </div>
      </div>

      {/* Download All Forms Button */}
      <div className="bg-white p-4 rounded-xl border shadow-sm mb-4">
        <button
          onClick={downloadAllRecordsAsCsv}
          disabled={zipping || filteredRegistrations.length === 0}
          className={`w-full px-6 py-3 rounded-lg font-black text-sm uppercase transition-all flex items-center justify-center gap-2 ${
            zipping || filteredRegistrations.length === 0
              ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
              : 'bg-green-600 text-white hover:bg-green-700 hover:scale-105'
          }`}
        >
          {zipping ? (
            <>
              <Loader className="animate-spin" size={16} />
              Creating ZIP...
            </>
          ) : (
            <>
              Download client records (CSV) ({filteredRegistrations.length} clients)
            </>
          )}
        </button>
        <p className="text-[9px] text-slate-400 text-center mt-2">
          Includes submitted form fields, payment references/status, and document links. Opens in Excel or Google Sheets.
        </p>
      </div>

      {/* Clients List */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[800px]">
            <thead className="bg-slate-50 text-[9px] md:text-[10px] uppercase font-black text-slate-400">
              <tr>
                <th className="p-2 md:p-4">Client Name</th>
                <th className="p-2 md:p-4">Service</th>
                <th className="p-2 md:p-4">Business Category</th>
                <th className="p-2 md:p-4">Business Nature</th>
                <th className="p-2 md:p-4">Amount</th>
                <th className="p-2 md:p-4">Documents</th>
                <th className="p-2 md:p-4">Payment</th>
                <th className="p-2 md:p-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRegistrations.map((reg) => {
                const docStatus = getDocumentStatus(reg);
                const isPaid = reg.payment_status === 'paid';
                const businessCategory = reg.full_details?.business_category || reg.business_category || 'N/A';
                const businessNature = reg.full_details?.business_nature || reg.business_nature || 'N/A';
                return (
                  <tr key={reg.id} className="hover:bg-blue-50 transition-colors">
                    <td className="p-2 md:p-4">
                      <div>
                        <p className="font-bold text-slate-800 text-sm">{reg.surname} {reg.firstname}</p>
                        <p className="text-[9px] md:text-[10px] text-slate-400">{reg.email || 'No email'}</p>
                      </div>
                    </td>
                    <td className="p-2 md:p-4">
                      <p className="font-bold text-blue-600 text-xs md:text-sm">{reg.service_type}</p>
                    </td>
                    <td className="p-2 md:p-4">
                      <p className="text-xs md:text-sm font-medium text-slate-700 truncate max-w-[120px]" title={businessCategory}>
                        {businessCategory}
                      </p>
                    </td>
                    <td className="p-2 md:p-4">
                      <p className="text-xs md:text-sm font-medium text-slate-700 truncate max-w-[150px]" title={businessNature}>
                        {businessNature}
                      </p>
                    </td>
                    <td className="p-2 md:p-4">
                      <p className="font-black text-green-600 text-sm md:text-lg">₦{parseInt(reg.amount).toLocaleString()}</p>
                    </td>
                    <td className="p-2 md:p-4">
                      <span className={`text-[10px] md:text-xs font-black px-2 py-1 rounded-full ${docStatus.complete ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                        {docStatus.complete ? '✓ VERIFIED' : 'INCOMPLETE'}
                      </span>
                    </td>
                    <td className="p-2 md:p-4">
                      <span className={`text-[10px] md:text-xs font-black px-2 py-1 rounded-full ${isPaid ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {isPaid ? '✅ PAID' : '⏳ PENDING'}
                      </span>
                    </td>
                    <td className="p-2 md:p-4 text-center">
                      <div className="flex flex-col md:flex-row gap-1 md:gap-2 justify-center">
                        <button
                          onClick={() => setSelectedClient(reg)}
                          className="px-2 md:px-3 py-1 rounded-lg bg-blue-600 text-white font-bold text-[10px] md:text-xs hover:bg-blue-700 transition-all"
                        >
                          VIEW
                        </button>
                        <button
                          onClick={async () => {
                            if (window.confirm(`Delete ${reg.surname} ${reg.firstname}? This cannot be undone.`)) {
                              try {
                                const { error } = await supabase.from('registrations').delete().eq('id', reg.id);
                                if (error) throw error;
                                alert('✅ Registration deleted successfully');
                                await fetchData();
                              } catch (err) {
                                alert(`❌ Delete failed: ${err.message}`);
                              }
                            }
                          }}
                          className="px-2 md:px-3 py-1 rounded-lg bg-red-600 text-white font-bold text-[10px] md:text-xs hover:bg-red-700 transition-all"
                        >
                          DELETE
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* CLIENT DETAIL MODAL */}
      {selectedClient && (
        <div className="fixed inset-0 bg-black/80 z-[999] flex items-center justify-center p-3 md:p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl md:rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl">
            {/* Modal Header */}
            <div className="p-4 md:p-6 bg-gradient-to-r from-slate-900 to-blue-900 text-white flex justify-between items-start sticky top-0 z-10">
              <div>
                <h3 className="text-sm md:text-lg font-black uppercase">Client Verification Details</h3>
                <p className="text-[10px] text-slate-300 font-bold mt-1">Ref: {selectedClient.paystack_ref}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => downloadClientForm(selectedClient)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1 transition-all"
                >
                  📄 Download Form
                </button>
                <button
                  onClick={() => downloadAllAsZip(selectedClient)}
                  disabled={zipping}
                  className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1 transition-all disabled:opacity-50"
                >
                  {zipping ? <Loader className="animate-spin" size={12} /> : '📁'} Download Docs
                </button>
                <button onClick={() => setSelectedClient(null)} className="hover:text-red-400 transition-colors"><X size={24} /></button>
              </div>
            </div>

            <div className="p-4 md:p-8 space-y-6">
              {/* Client Header */}
              <div className="bg-gradient-to-r from-blue-50 to-slate-50 p-4 rounded-xl border-2 border-blue-200">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Full Name</p>
                    <p className="font-black text-lg text-slate-800">{selectedClient.surname} {selectedClient.firstname}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Service</p>
                    <p className="font-black text-blue-600">{selectedClient.service_type}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Amount Paid</p>
                    <p className="font-black text-green-600 text-lg">₦{parseInt(selectedClient.amount).toLocaleString()}</p>
                  </div>
                </div>
              </div>

              {/* Registration Data */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b pb-2">Registration Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Object.entries(selectedClient.full_details || {}).map(([key, value]) => {
                    if (key === 'uploaded_docs' || key === 'documents') return null;
                    return (
                      <div key={key} className="p-3 border rounded-lg bg-slate-50 shadow-sm">
                        <p className="text-[9px] font-black text-slate-400 uppercase mb-1">{key.replace(/[-_]/g, ' ')}</p>
                        <p className="text-sm font-bold text-slate-800 break-words">{value || '—'}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Verification Documents Gallery */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Verification Documents</h4>
                  <span className={`text-xs font-black px-2 py-1 rounded ${getDocumentStatus(selectedClient).complete ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                    {getDocumentStatus(selectedClient).uploaded}/{getDocumentStatus(selectedClient).required}
                  </span>
                </div>
                
                {Object.keys(getDocuments(selectedClient)).length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {Object.entries(getDocuments(selectedClient)).map(([docType, urls]) => {
                      // Filter out empty arrays and null values
                      const validUrls = Array.isArray(urls) ? urls.filter(url => url && typeof url === 'string') : [];
                      
                      return validUrls.length > 0 ? validUrls.map((url, index) => (
                        <a 
                          key={`${docType}-${index}`} 
                          href={url} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="group block relative aspect-square border-2 border-slate-200 rounded-xl overflow-hidden hover:border-blue-500 transition-all shadow-sm hover:shadow-lg"
                        >
                          <img 
                            src={url} 
                            alt={docType}
                            onError={(e) => {
                              console.error(`Failed to load document image: ${url}`);
                              e.target.style.display = 'none';
                            }}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform" 
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-black/70 p-2 text-center backdrop-blur-sm">
                            <p className="text-[8px] text-white font-black uppercase">{docType}</p>
                          </div>
                        </a>
                      )) : null;
                    })}
                  </div>
                ) : (
                  <div className="p-6 text-center bg-slate-50 rounded-xl border-2 border-dashed border-slate-300">
                    <p className="text-slate-400 font-bold text-sm">No documents uploaded yet</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

//  2. SERVICES MANAGER
const ServicesManager = ({ services, fetchData }) => {
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({});
  const save = async () => {
    await supabase.from('services').update({ name: formData.name, price: formData.price, old_price: formData.old_price }).eq('id', editId);
    setEditId(null); fetchData(); alert("Service Updated!");
  };
  return (
    <div className="bg-white rounded-xl md:rounded-2xl shadow-sm border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-[10px] md:text-xs uppercase font-black text-slate-400">
            <tr><th className="p-2 md:p-4">Name</th><th className="p-2 md:p-4">Old Price</th><th className="p-2 md:p-4">New Price</th><th className="p-2 md:p-4">Edit</th></tr>
          </thead>
          <tbody>
            {services.map(s => (
              <tr key={s.id} className="border-b hover:bg-slate-50">
                {editId === s.id ? (
                  <>
                    <td className="p-2 md:p-4"><input className="border p-1.5 md:p-2 rounded w-full text-xs md:text-base font-bold bg-yellow-50" value={formData.name} onChange={e=>setFormData({...formData, name: e.target.value})}/></td>
                    <td className="p-2 md:p-4"><input className="border p-1.5 md:p-2 rounded w-16 md:w-20 text-xs md:text-base bg-yellow-50" value={formData.old_price} onChange={e=>setFormData({...formData, old_price: e.target.value})}/></td>
                    <td className="p-2 md:p-4"><input className="border p-1.5 md:p-2 rounded w-16 md:w-20 text-xs md:text-base font-bold text-green-600 bg-yellow-50" value={formData.price} onChange={e=>setFormData({...formData, price: e.target.value})}/></td>
                    <td className="p-2 md:p-4 flex gap-1 md:gap-2">
                      <button onClick={save} className="bg-green-100 text-green-600 p-1.5 md:p-2 rounded"><Check size={14} /></button>
                      <button onClick={()=>setEditId(null)} className="bg-red-100 text-red-600 p-1.5 md:p-2 rounded"><X size={14} /></button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="p-2 md:p-4 font-bold text-xs md:text-base">{s.name}</td>
                    <td className="p-2 md:p-4 line-through text-xs md:text-base text-slate-400">₦{parseInt(s.old_price).toLocaleString()}</td>
                    <td className="p-2 md:p-4 font-black text-xs md:text-base text-green-600">₦{parseInt(s.price).toLocaleString()}</td>
                    <td className="p-2 md:p-4"><button onClick={()=>{setEditId(s.id); setFormData(s)}} className="text-blue-500 hover:bg-blue-50 p-1.5 md:p-2 rounded"><Edit3 size={14} /></button></td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

//  3. NEWS MANAGER
const NewsManager = ({ news, fetchData }) => {
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const values = { title: title.trim(), content: content.trim() };
    const result = editingId
      ? await supabase.from('news').update(values).eq('id', editingId)
      : await supabase.from('news').insert([{ ...values, date: new Date().toISOString().split('T')[0] }]);
    if (result.error) return alert(`Unable to save this update: ${result.error.message}`);
    setEditingId(null); setTitle(''); setContent(''); fetchData();
    alert(editingId ? 'Update saved!' : 'Update published!');
  };
  const startEditing = (post) => { setEditingId(post.id); setTitle(post.title || ''); setContent(post.content || ''); };
  const cancelEditing = () => { setEditingId(null); setTitle(''); setContent(''); };
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8">
      <div className="bg-white p-4 md:p-6 rounded-xl border shadow-sm h-fit">
        <h3 className="font-bold text-xs md:text-sm uppercase mb-2 text-slate-400">{editingId ? 'Edit published update' : 'Post website update'}</h3>
        <p className="text-xs text-slate-500 mb-4">Use a clear headline and explain what changed, who it affects, and the next action.</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="news-title" className="block text-xs font-bold text-slate-600 mb-1">Headline</label>
          <input id="news-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Example: CAC business-name registration update" maxLength="120" className="w-full border p-2 md:p-3 mb-3 text-sm md:text-base rounded font-bold" required/>
          <label htmlFor="news-content" className="block text-xs font-bold text-slate-600 mb-1">Update details</label>
          <textarea id="news-content" value={content} onChange={(e) => setContent(e.target.value)} placeholder="State the update, any requirements or dates, and how customers should proceed." className="w-full border p-2 md:p-3 mb-3 md:mb-4 text-sm md:text-base rounded h-32" required/>
          <div className="flex gap-3">
            <button type="submit" className="flex-1 bg-blue-600 text-white py-2.5 md:py-3 rounded text-sm md:text-base font-bold hover:bg-green-600 transition-all">{editingId ? 'SAVE CHANGES' : 'PUBLISH NOW'}</button>
            {editingId && <button type="button" onClick={cancelEditing} className="px-4 border border-slate-300 rounded text-sm font-bold text-slate-600 hover:bg-slate-50">CANCEL</button>}
          </div>
        </form>
      </div>
      <div className="space-y-3 md:space-y-4">
        {news.map(p=>(
          <div key={p.id} className="bg-white p-4 md:p-5 rounded-xl border shadow-sm flex justify-between group hover:border-blue-600">
            <div><span className="text-[9px] md:text-[10px] font-black text-green-600">{p.date}</span><h4 className="font-bold text-sm md:text-base text-slate-800">{p.title}</h4></div>
            <div className="flex items-center">
              <button onClick={() => startEditing(p)} aria-label={`Edit ${p.title}`} className="text-blue-400 hover:text-blue-600 p-1.5 md:p-2"><Edit3 size={16} /></button>
              <button onClick={async()=>{if(window.confirm("Delete this update?")){const { error } = await supabase.from('news').delete().eq('id', p.id); if(error) alert(`Unable to delete: ${error.message}`); else fetchData();}}} aria-label={`Delete ${p.title}`} className="text-red-300 hover:text-red-600 p-1.5 md:p-2"><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

//  4. HERO SLIDES MANAGER
const SlidesManager = ({ slides, fetchData, handleUpload, uploadingId }) => {
  const [newSlide, setNewSlide] = useState({ title: '', subtitle: '', image_url: '' });
  const addSlide = async () => {
    if(!newSlide.image_url) return alert("Please upload an image first!");
    const { error } = await supabase.from('hero_slides').insert([newSlide]);
    if(!error) { setNewSlide({ title: '', subtitle: '', image_url: '' }); fetchData(); alert("Slide Published!"); }
  };
  return (
    <div className="space-y-6 md:space-y-8">
      <div className="bg-white p-4 md:p-6 rounded-xl border shadow-sm">
        <h3 className="font-bold text-xs md:text-sm uppercase mb-4 md:mb-6 text-slate-400 tracking-wider">New Banner Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 mb-4 md:mb-6">
          <input className="border p-2 rounded-lg text-xs md:text-sm font-bold bg-slate-50" value={newSlide.title} onChange={e=>setNewSlide({...newSlide, title: e.target.value})} placeholder="Heading"/>
          <input className="border p-2 rounded-lg text-xs md:text-sm bg-slate-50" value={newSlide.subtitle} onChange={e=>setNewSlide({...newSlide, subtitle: e.target.value})} placeholder="Subtitle"/>
        </div>
        <div className="mb-4">
          {newSlide.image_url ? (
            <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-900">
              <img src={newSlide.image_url} className="w-full h-full object-contain" alt="preview"/>
              <button onClick={()=>setNewSlide({...newSlide, image_url: ''})} className="absolute top-2 right-2 bg-white text-red-600 p-1 rounded-full"><X size={16}/></button>
            </div>
          ) : (
            <label className="border-2 border-dashed aspect-video flex flex-col items-center justify-center cursor-pointer rounded-xl">
              <ImageIcon size={24} className="text-slate-400 mb-2"/>
              <span className="text-xs font-bold text-slate-500">{uploadingId === 'slide-upload' ? 'Uploading...' : 'Click to upload banner'}</span>
              <input type="file" className="hidden" accept="image/*" onChange={async(e)=>{
                const url = await handleUpload(e.target.files[0], 'slide-upload');
                if(url) setNewSlide({...newSlide, image_url: url});
              }}/>
            </label>
          )}
        </div>
        <button onClick={addSlide} className="bg-blue-600 text-white px-6 py-2 rounded-lg font-black text-xs uppercase">Publish</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {slides.map(s => (
          <div key={s.id} className="relative aspect-video border rounded-xl overflow-hidden">
            <img src={s.image_url} className="w-full h-full object-cover" alt="slide"/>
            <button onClick={async()=>{if(window.confirm("Delete?")){await supabase.from('hero_slides').delete().eq('id', s.id); fetchData();}}} className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded"><Trash2 size={14}/></button>
          </div>
        ))}
      </div>
    </div>
  );
};

//  5. REVENUE MANAGER - PAYSTACK REVENUE DASHBOARD
const RevenueManager = ({ registrations }) => {
  const [resetDashboard, setResetDashboard] = useState(false);

  // Calculate revenue data
  const paidRegistrations = registrations.filter(reg => reg.payment_status === 'paid');

  // Group by date
  const revenueByDate = paidRegistrations.reduce((acc, reg) => {
    const date = new Date(reg.created_at).toISOString().split('T')[0];
    if (!acc[date]) acc[date] = { amount: 0, count: 0 };
    acc[date].amount += parseInt(reg.amount);
    acc[date].count += 1;
    return acc;
  }, {});

  // Prepare chart data (last 30 days)
  const chartData = Object.entries(revenueByDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-30)
    .map(([date, data]) => ({
      date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      revenue: data.amount,
      transactions: data.count
    }));

  // Calculate totals
  const totalRevenue = paidRegistrations.reduce((sum, reg) => sum + parseInt(reg.amount), 0);
  const totalTransactions = paidRegistrations.length;
  const averageTransaction = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

  // Today's revenue
  const today = new Date().toISOString().split('T')[0];
  const todayRevenue = revenueByDate[today]?.amount || 0;
  const todayTransactions = revenueByDate[today]?.count || 0;

  const handleResetDashboard = () => {
    if (window.confirm('Are you sure you want to reset the dashboard view? This will clear the current display but keep all transaction history in the database.')) {
      setResetDashboard(true);
      setTimeout(() => setResetDashboard(false), 100); // Temporary reset
      alert('Dashboard view has been reset. Transaction history remains intact.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Revenue Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <div className="bg-white p-4 rounded-xl border shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase">Total Revenue</p>
              <p className="text-2xl font-black text-green-600">₦{totalRevenue.toLocaleString()}</p>
            </div>
            <DollarSign className="text-green-500" size={24} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase">Total Transactions</p>
              <p className="text-2xl font-black text-blue-600">{totalTransactions}</p>
            </div>
            <FileText className="text-blue-500" size={24} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase">Today's Revenue</p>
              <p className="text-2xl font-black text-purple-600">₦{todayRevenue.toLocaleString()}</p>
            </div>
            <TrendingUp className="text-purple-500" size={24} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase">Avg Transaction</p>
              <p className="text-2xl font-black text-orange-600">₦{Math.round(averageTransaction).toLocaleString()}</p>
            </div>
            <Check className="text-orange-500" size={24} />
          </div>
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="bg-white p-6 rounded-xl border shadow-sm">
        <h3 className="text-lg font-black text-slate-800 mb-4">Revenue Trend (Last 30 Days)</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip
                formatter={(value, name) => [
                  name === 'revenue' ? `₦${value.toLocaleString()}` : value,
                  name === 'revenue' ? 'Revenue' : 'Transactions'
                ]}
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#16a34a"
                strokeWidth={3}
                dot={{ fill: '#16a34a', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Service Revenue Breakdown */}
      <div className="bg-white p-6 rounded-xl border shadow-sm">
        <h3 className="text-lg font-black text-slate-800 mb-4">Revenue by Service Type</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={
              Object.entries(
                paidRegistrations.reduce((acc, reg) => {
                  const service = reg.service_type;
                  if (!acc[service]) acc[service] = 0;
                  acc[service] += parseInt(reg.amount);
                  return acc;
                }, {})
              ).map(([service, amount]) => ({ service, amount }))
            }>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="service" />
              <YAxis />
              <Tooltip formatter={(value) => `₦${value.toLocaleString()}`} />
              <Bar dataKey="amount" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="p-4 border-b">
          <h3 className="text-lg font-black text-slate-800">Recent Paystack Transactions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[600px]">
            <thead className="bg-slate-50 text-[9px] md:text-[10px] uppercase font-black text-slate-400">
              <tr>
                <th className="p-2 md:p-4">Date</th>
                <th className="p-2 md:p-4">Client</th>
                <th className="p-2 md:p-4">Service</th>
                <th className="p-2 md:p-4">Amount</th>
                <th className="p-2 md:p-4">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paidRegistrations.slice(0, 10).map((reg) => (
                <tr key={reg.id} className="hover:bg-blue-50 transition-colors">
                  <td className="p-2 md:p-4">
                    <p className="font-bold text-slate-800 text-sm">
                      {new Date(reg.created_at).toLocaleDateString()}
                    </p>
                  </td>
                  <td className="p-2 md:p-4">
                    <p className="font-bold text-slate-800 text-sm">
                      {reg.surname} {reg.firstname}
                    </p>
                  </td>
                  <td className="p-2 md:p-4">
                    <p className="font-bold text-blue-600 text-xs md:text-sm">
                      {reg.service_type}
                    </p>
                  </td>
                  <td className="p-2 md:p-4">
                    <p className="font-black text-green-600 text-sm md:text-lg">
                      ₦{parseInt(reg.amount).toLocaleString()}
                    </p>
                  </td>
                  <td className="p-2 md:p-4">
                    <p className="text-xs font-mono text-slate-600">
                      {reg.paystack_ref}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

//  6. ASSETS MANAGER
const AssetsManager = ({ assets, fetchData, handleUpload, uploadingId }) => {
  const assetSettings = [
    { key: 'agent_photo', label: 'Doris profile photo', shape: 'square' },
    { key: 'oat_seal', label: 'Accreditation seal', shape: 'square' },
    { key: 'certificate_1', label: 'Certificate proof 01', shape: 'wide' },
    { key: 'certificate_2', label: 'Certificate proof 02', shape: 'wide' },
    { key: 'proof_1', label: 'Delivery proof 01', shape: 'portrait' },
    { key: 'proof_2', label: 'Delivery proof 02', shape: 'portrait' },
    { key: 'proof_3', label: 'Delivery proof 03', shape: 'portrait' },
    { key: 'proof_4', label: 'Delivery proof 04', shape: 'portrait' }
  ];

  return (
    <div className="space-y-5 pb-20">
      <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-950">
        <strong className="block font-black">Publishing assets</strong>
        <span>Images are resized and converted to WebP before storage. Empty proof slots stay hidden from the public website.</span>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {assetSettings.map((item) => {
        const assetData = assets.find(a => a.key === item.key) || {};
        const previewClass = item.shape === 'portrait' ? 'aspect-[4/5]' : item.shape === 'wide' ? 'aspect-[16/9]' : 'aspect-square';

        return (
          <div key={item.key} className="bg-white p-5 md:p-6 rounded-2xl border shadow-sm flex flex-col">
            <h4 className="font-bold text-[10px] uppercase text-slate-400 mb-6 tracking-widest">{item.label}</h4>

            <div className={`${previewClass} w-full overflow-hidden rounded-xl border bg-slate-50 mb-5`}>
              {assetData.image_url ? <img
                src={assetData.image_url}
                className={`h-full w-full object-cover ${uploadingId === item.key ? 'opacity-30 animate-pulse' : ''}`}
                alt={item.label}
                width="800"
                height="800"
              /> : <div className="flex h-full items-center justify-center text-xs font-bold uppercase tracking-widest text-slate-400">Not uploaded</div>}
            </div>

            <label className="inline-flex w-fit cursor-pointer items-center rounded-full bg-slate-900 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-emerald-700">
              {uploadingId === item.key ? 'Optimizing...' : assetData.image_url ? 'Replace image' : 'Upload image'}
              <input
                type="file"
                className="hidden"
                accept="image/jpeg,image/png,image/webp"
                onChange={async (e) => {
                  const file = e.target.files[0];
                  if (!file) return;

                  // 1. Upload to storage bucket
                  const newUrl = await handleUpload(file, item.key);

                  if (newUrl) {
                    // 2. Use upsert to insert if not exists, or update if exists
                    const { error } = await supabase
                      .from('site_assets')
                    .upsert({ 
                      key: item.key, 
                      image_url: newUrl,
                      description: item.label
                      }, { 
                        onConflict: 'key',
                        ignoreDuplicates: false 
                      });

                    if (error) {
                      console.error("Backend Error:", error);
                      alert("Backend Error: " + error.message);
                    } else {
                      await fetchData();
                      alert(`✅ ${item.label} connected to backend!`);
                    }
                  }
                }}
              />
            </label>
          </div>
        );
      })}
      </div>
    </div>
  );
};

const AnalyticsManager = ({ events }) => {
  const pageViews = events.filter((event) => event.event_type === 'page_view').length;
  const uniqueVisitors = new Set(events.map((event) => event.visitor_id).filter(Boolean)).size;
  const interactions = events.filter((event) => event.event_type === 'click').length;
  const topPages = Object.entries(events.reduce((counts, event) => {
    if (event.page_path) counts[event.page_path] = (counts[event.page_path] || 0) + 1;
    return counts;
  }, {})).sort(([, a], [, b]) => b - a).slice(0, 5);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="bg-white p-5 rounded-2xl border shadow-sm"><div className="flex items-center justify-between text-slate-400"><span className="text-[10px] font-black uppercase tracking-widest">Unique visitors</span><Users size={17}/></div><p className="mt-3 text-3xl font-black text-slate-900">{uniqueVisitors}</p><p className="mt-1 text-xs text-slate-500">Anonymous visitor IDs only</p></div>
        <div className="bg-white p-5 rounded-2xl border shadow-sm"><div className="flex items-center justify-between text-slate-400"><span className="text-[10px] font-black uppercase tracking-widest">Page views</span><Eye size={17}/></div><p className="mt-3 text-3xl font-black text-slate-900">{pageViews}</p><p className="mt-1 text-xs text-slate-500">Recorded from the public site</p></div>
        <div className="bg-white p-5 rounded-2xl border shadow-sm"><div className="flex items-center justify-between text-slate-400"><span className="text-[10px] font-black uppercase tracking-widest">Interactions</span><Activity size={17}/></div><p className="mt-3 text-3xl font-black text-slate-900">{interactions}</p><p className="mt-1 text-xs text-slate-500">Clicks and scroll milestones</p></div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_1.25fr]">
        <div className="bg-white rounded-2xl border shadow-sm p-5">
          <h2 className="font-black text-slate-900">Top pages</h2>
          <div className="mt-4 space-y-3">{topPages.length ? topPages.map(([path, count]) => <div key={path} className="flex items-center justify-between gap-4 text-sm"><span className="truncate text-slate-600">{path}</span><strong className="text-slate-900">{count}</strong></div>) : <p className="text-sm text-slate-500">No anonymous activity has been recorded yet.</p>}</div>
        </div>
        <div className="bg-white rounded-2xl border shadow-sm p-5 overflow-hidden">
          <h2 className="font-black text-slate-900">Recent activity</h2>
          <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead className="text-[10px] uppercase tracking-widest text-slate-400"><tr><th className="pb-3">Time</th><th className="pb-3">Event</th><th className="pb-3">Page</th><th className="pb-3">Label</th></tr></thead><tbody className="divide-y divide-slate-100">{events.slice(0, 12).map((event) => <tr key={event.id}><td className="py-3 text-slate-500">{event.created_at ? new Date(event.created_at).toLocaleString() : '—'}</td><td className="py-3 font-bold text-slate-800">{event.event_type}</td><td className="py-3 text-slate-500">{event.page_path}</td><td className="py-3 text-slate-500">{event.event_label || '—'}</td></tr>)}</tbody></table></div>
        </div>
      </div>
      <p className="text-xs text-slate-400">Analytics are intentionally anonymous. Form values, names, email addresses, phone numbers, payment references, and documents are never written to this table.</p>
    </div>
  );
};

//  MAIN ADMIN DASHBOARD
const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('orders');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadingId, setUploadingId] = useState(null);
  const [data, setData] = useState({ registrations: [], services: [], news: [], slides: [], assets: [], analytics: [] });
  const [connectionStatus, setConnectionStatus] = useState('connecting'); // connecting, connected, error
  const [errorMsg, setErrorMsg] = useState('');
  const [analyticsError, setAnalyticsError] = useState('');
  const [authChecked, setAuthChecked] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');

  // Auth gate. The registrations SELECT is protected by RLS policies that only
  // admit the `authenticated` role, so the query MUST run inside a real
  // Supabase session. Without this guard the request goes out as `anon` and
  // PostgREST returns 200 with an empty array — a silent, error-free failure.
  useEffect(() => {
    const { data: authData } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setAuthChecked(true);
        navigate('/admin', { replace: true });
        return;
      }

      setAdminEmail(session.user?.email || '');
      setAuthChecked(true);

      // Defer the fetch out of the auth callback to avoid a deadlock with
      // Supabase's internal auth lock.
      setTimeout(fetchData, 0);
    });

    return () => authData.subscription.unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/admin', { replace: true });
  };

  const fetchData = async () => {
    setLoading(true);
    setConnectionStatus('connecting');
    setErrorMsg('');
    setAnalyticsError('');
    
    try {
      console.log('📡 Connecting to Supabase...');
      console.log('🔌 Supabase URL:', supabase.supabaseUrl || 'using default');
      
      // Test each table one by one for better error handling
      let r, s, n, sl, a;
      
      try {
        console.log('📋 Fetching registrations...');
        const result = await supabase.from('registrations').select('*').order('created_at', { ascending: false });
        if (result.error) throw new Error(`Registrations: ${result.error.message}`);
        r = result;
        console.log('✅ Registrations fetched:', r.data?.length || 0);
      } catch (err) {
        console.error('❌ Registrations error:', err.message);
        throw new Error(`Registrations table error: ${err.message}`);
      }

      // Analytics is optional so a missing table never blocks the operational dashboard.
      const analyticsResult = await supabase
        .from('site_events')
        .select('id, created_at, visitor_id, session_id, event_type, event_label, page_path, metadata')
        .order('created_at', { ascending: false })
        .limit(500);
      setAnalyticsError(analyticsResult.error?.message || '');
      
      try {
        console.log('💰 Fetching services...');
        const result = await supabase.from('services').select('*').order('display_order');
        if (result.error) throw new Error(`Services: ${result.error.message}`);
        s = result;
        console.log('✅ Services fetched:', s.data?.length || 0);
      } catch (err) {
        console.error('❌ Services error:', err.message);
        throw new Error(`Services table error: ${err.message}`);
      }
      
      try {
        console.log('📰 Fetching news...');
        const result = await supabase.from('news').select('*').order('id', { ascending: false });
        if (result.error) throw new Error(`News: ${result.error.message}`);
        n = result;
        console.log('✅ News fetched:', n.data?.length || 0);
      } catch (err) {
        console.error('❌ News error:', err.message);
        throw new Error(`News table error: ${err.message}`);
      }
      
      try {
        console.log('🖼️ Fetching hero slides...');
        const result = await supabase.from('hero_slides').select('*').order('id');
        if (result.error) throw new Error(`Slides: ${result.error.message}`);
        sl = result;
        console.log('✅ Slides fetched:', sl.data?.length || 0);
      } catch (err) {
        console.error('❌ Slides error:', err.message);
        throw new Error(`Hero slides table error: ${err.message}`);
      }
      
      try {
        console.log('📦 Fetching site assets...');
        const result = await supabase.from('site_assets').select('*');
        if (result.error) throw new Error(`Assets: ${result.error.message}`);
        a = result;
        console.log('✅ Assets fetched:', a.data?.length || 0);
      } catch (err) {
        console.error('❌ Assets error:', err.message);
        throw new Error(`Site assets table error: ${err.message}`);
      }

      console.log(`✅ Supabase Connected Successfully!`);
      console.log(`📋 Registrations: ${r.data?.length || 0} clients`);
      console.log(`💰 Services: ${s.data?.length || 0} items`);
      console.log(`📰 News: ${n.data?.length || 0} posts`);
      console.log(`🖼️ Slides: ${sl.data?.length || 0} banners`);
      console.log(`📦 Assets: ${a.data?.length || 0} images`);

      setData({ 
        registrations: r.data || [], 
        services: s.data || [], 
        news: n.data || [], 
        slides: sl.data || [], 
        assets: a.data || [],
        analytics: analyticsResult.data || []
      });
      
      setConnectionStatus('connected');
      setErrorMsg('');
    } catch (error) {
      console.error('❌ Supabase Connection Error:', error);
      console.error('Error details:', error);
      setConnectionStatus('error');
      setErrorMsg(error.message || 'Failed to connect to Supabase');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (file, contextId) => {
    if (!file) return null;
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.');
      return null;
    }
    if (file.size > 25 * 1024 * 1024) {
      alert('Please select an image smaller than 25 MB.');
      return null;
    }
    setUploadingId(contextId);
    try {
      const isHeroSlide = contextId === 'slide-upload';
      const isProof = contextId.startsWith('proof_') || contextId.startsWith('certificate_');
      const optimizedFile = await compressImage(
        file,
        isHeroSlide ? 1600 : isProof ? 1200 : 1000,
        isHeroSlide ? 900 : isProof ? 1600 : 1200
      );
      const fileName = `${Date.now()}_${contextId}.webp`;
      
      // Upload with public read access
      const { data, error } = await supabase.storage
        .from('images')
        .upload(fileName, optimizedFile, {
          cacheControl: '31536000',
          upsert: false,
          contentType: 'image/webp'
        });
      
      if (error) throw error;
      
      // Get the public URL properly
      const { data: urlData } = supabase.storage
        .from('images')
        .getPublicUrl(fileName);
      
      const publicUrl = urlData.publicUrl;
      
      console.log('✅ Upload successful:', publicUrl);
      setUploadingId(null);
      return publicUrl;
    } catch (error) {
      console.error('❌ Upload error:', error);
      alert("Upload Failed: " + error.message);
      setUploadingId(null);
      return null;
    }
  };

  // Hold the render until we know whether a valid session exists, so we never
  // render an empty dashboard and mistake it for "no clients yet".
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600">
          <Loader className="animate-spin text-blue-600" size={24} />
          <span className="font-bold">Verifying admin session…</span>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'orders', icon: <FileText size={18}/>, label: 'Orders' },
    { id: 'revenue', icon: <TrendingUp size={18}/>, label: 'Revenue' },
    { id: 'slides', icon: <Layout size={18}/>, label: 'Slides' },
    { id: 'services', icon: <DollarSign size={18}/>, label: 'Prices' },
    { id: 'news', icon: <Newspaper size={18}/>, label: 'News' },
    { id: 'assets', icon: <Camera size={18}/>, label: 'Assets' },
    { id: 'analytics', icon: <Activity size={18}/>, label: 'Analytics' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 bg-black/50 z-40" onClick={() => setMobileMenuOpen(false)}>
          <div className="bg-blue-600 text-white w-64 h-full p-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <nav className="space-y-3 mt-8">
              {tabs.map(tab => (
                <button key={tab.id} onClick={() => {setActiveTab(tab.id); setMobileMenuOpen(false);}} className={`w-full p-2.5 rounded-lg text-left font-bold flex gap-2 text-sm ${activeTab===tab.id?'bg-white text-blue-600':'hover:bg-white/10'}`}>
                  {tab.icon} {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row">
        <div className="hidden md:flex w-64 bg-blue-600 text-white p-4 flex-col min-h-screen sticky top-0">
          <nav className="space-y-2 mt-4">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`w-full p-3 rounded-lg text-left font-bold flex gap-2 text-sm transition-all ${activeTab===tab.id?'bg-white text-blue-600 shadow-lg':'hover:bg-white/10'}`}>
                {tab.icon} {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex-grow p-3 md:p-6 w-full">
          {/* Mobile Header */}
          <div className="md:hidden flex justify-between items-center mb-4 pb-3 border-b">
            <button onClick={() => setMobileMenuOpen(true)} className="p-2 bg-blue-600 text-white rounded-lg">
              <Menu size={20} />
            </button>
            <h1 className="text-lg font-black uppercase text-blue-600">{activeTab} Manager</h1>
            <div className={`text-xs font-black px-2 py-1 rounded-full ${connectionStatus === 'connected' ? 'bg-green-100 text-green-700' : connectionStatus === 'error' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
              {connectionStatus === 'connected' && '🟢'}
              {connectionStatus === 'error' && '🔴'}
              {connectionStatus === 'connecting' && '🟡'}
            </div>
          </div>

          {/* Connection Status Bar */}
          {connectionStatus === 'error' && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 rounded-lg">
              <p className="text-sm font-bold text-red-700">❌ Database Connection Error</p>
              <p className="text-xs text-red-600 mt-1">{errorMsg}</p>
              <button onClick={fetchData} className="mt-2 text-xs font-bold text-red-600 hover:text-red-800 underline">🔄 Retry Connection</button>
            </div>
          )}

          <header className="hidden md:flex justify-between items-center mb-6 border-b pb-4">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black uppercase text-blue-600">{activeTab} Manager</h1>
              <div className={`text-xs font-black px-2 py-1 rounded-full ${connectionStatus === 'connected' ? 'bg-green-100 text-green-700' : connectionStatus === 'error' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                {connectionStatus === 'connected' && '🟢 Connected'}
                {connectionStatus === 'error' && '🔴 Error'}
                {connectionStatus === 'connecting' && '🟡 Connecting...'}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {adminEmail && (
                <span className="hidden lg:inline text-xs font-bold text-slate-500 truncate max-w-[180px]">{adminEmail}</span>
              )}
              {loading && <Loader className="animate-spin text-green-600" size={18} />}
              <button onClick={fetchData} className="text-xs font-bold text-blue-600 hover:text-blue-800 px-2 py-1 bg-blue-50 rounded hover:bg-blue-100 transition-all">🔄 Refresh</button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 text-xs font-bold text-red-600 hover:text-red-800 px-2 py-1 bg-red-50 rounded hover:bg-red-100 transition-all"
                title="Sign out"
              >
                <LogOut size={13} /> Logout
              </button>
            </div>
          </header>

          {connectionStatus === 'connected' && data.registrations.length === 0 && (
            <div className="mb-4 p-3 bg-amber-50 border-l-4 border-amber-500 rounded-lg">
              <p className="text-sm font-bold text-amber-800">⚠️ Connected, but 0 registrations returned</p>
              <p className="text-xs text-amber-700 mt-1">
                You are signed in as <strong>{adminEmail || 'unknown'}</strong>, so this is not an auth problem. Either no
                customer has completed payment yet, or the RLS SELECT policies are filtering every row. Check the
                <code className="mx-1 px-1 bg-amber-100 rounded">registrations</code> table directly in the Supabase SQL
                editor to confirm rows exist.
              </p>
            </div>
          )}

          {activeTab === 'orders' && <OrdersManager registrations={data.registrations} fetchData={fetchData} />}
          {activeTab === 'revenue' && <RevenueManager registrations={data.registrations} />}
          {activeTab === 'services' && <ServicesManager services={data.services} fetchData={fetchData} />}
          {activeTab === 'news' && <NewsManager news={data.news} fetchData={fetchData} />}
          {activeTab === 'slides' && <SlidesManager slides={data.slides} fetchData={fetchData} handleUpload={handleUpload} uploadingId={uploadingId} />}
          {activeTab === 'assets' && <AssetsManager assets={data.assets} fetchData={fetchData} handleUpload={handleUpload} uploadingId={uploadingId} />}
          {activeTab === 'analytics' && <AnalyticsManagerPanel events={data.analytics} analyticsError={analyticsError} />}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
