import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, ClipboardCheck, WalletCards, BadgeCheck, ArrowRight } from 'lucide-react';

const HowItWorks = () => {
  const steps = [
    {
      id: 1,
      number: '01',
      kicker: 'Choose',
      title: "Choose Your Service",
      description: "Select the registration type you need - Business Name, Company, NGO, Trademark, or any other CAC service.",
      icon: Briefcase,
    },
    {
      id: 2,
      number: '02',
      kicker: 'Details',
      title: "Provide Information",
      description: "Fill in your business details securely. Our form guides you through every required field with clear instructions.",
      icon: ClipboardCheck,
    },
    {
      id: 3,
      number: '03',
      kicker: 'Payment',
      title: "Complete Payment",
      description: "Make a secure payment using your preferred method. We accept all major payment channels for your convenience.",
      icon: WalletCards,
    },
    {
      id: 4,
      number: '04',
      kicker: 'Delivery',
      title: "Receive Certificate",
      description: "Get your CAC certificate delivered directly. Processing typically takes 24-48 hours for business names.",
      icon: BadgeCheck,
    }
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  return (
    <section className="relative overflow-hidden bg-slate-50 py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          className="mb-12 text-center md:mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.28em] text-cac-green">
            The REX360 process
          </p>
          <h2 className="mb-4 text-3xl font-black tracking-tight text-slate-950 md:text-5xl">
            How It Works
          </h2>
          <p className="mx-auto max-w-2xl text-base font-medium leading-relaxed text-slate-600 md:text-lg">
            Simple, transparent, and hassle-free. Register your business in just 4 easy steps.
          </p>
          <div className="mx-auto mt-6 h-px w-16 bg-cac-green"></div>
        </motion.div>

        {/* Steps Container */}
        <div className="relative">
          <div className="absolute left-[12.5%] right-[12.5%] top-8 hidden h-px bg-slate-200 lg:block" aria-hidden="true" />
          <motion.div
            className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-6"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
          >
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <motion.article key={step.id} variants={itemVariants} className="relative flex gap-4 lg:flex-col lg:items-center lg:text-center">
                <motion.div
                  className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-cac-blue shadow-[0_8px_24px_rgba(15,23,42,0.06)]"
                  whileHover={{ y: -4, borderColor: '#059669', color: '#059669' }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ duration: 0.25 }}
                  aria-hidden="true"
                >
                  <Icon className="h-7 w-7" strokeWidth={1.7} />
                  <span className="absolute -right-2 -top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-cac-blue px-1.5 text-[10px] font-bold tracking-wide text-white shadow-sm">
                    {step.number}
                  </span>
                </motion.div>

                <div className="pt-1 lg:pt-5">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-cac-green">
                    {step.kicker}
                  </p>
                  <h3 className="mb-3 text-lg font-black leading-tight text-slate-950 md:text-xl">
                    {step.title}
                  </h3>
                  <p className="text-sm font-medium leading-relaxed text-slate-600 md:text-base">
                    {step.description}
                  </p>
                </div>
              </motion.article>
            );
          })}
          </motion.div>
        </div>

        {/* Call to Action */}
        <motion.div
          className="mt-16 md:mt-20 text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-gray-600 text-lg mb-6 font-medium">
            Ready to get started? Begin your registration now!
          </p>
          <motion.a
            href="/services"
            className="group inline-flex items-center gap-3 bg-gradient-to-r from-cac-green to-emerald-500 hover:from-emerald-400 hover:to-green-500 text-white font-bold py-3 md:py-4 px-8 md:px-10 rounded-xl transition-all duration-500 transform hover:scale-105 hover:shadow-xl active:scale-95 border-2 border-transparent hover:border-white/30"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <span className="text-base md:text-lg font-extrabold tracking-wide">Start Registration</span>
            <motion.div animate={{ x: [0, 8, 0] }} transition={{ duration: 2, repeat: Infinity }}>
              <ArrowRight className="w-5 h-5" />
            </motion.div>
          </motion.a>
        </motion.div>

        {/* Success Stats */}
        <motion.div
          className="mt-16 md:mt-20 grid grid-cols-3 gap-4 md:gap-8"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="text-center">
            <p className="text-3xl md:text-4xl font-black text-cac-green">500+</p>
            <p className="text-gray-600 text-sm md:text-base font-medium mt-2">Companies Registered</p>
          </div>
          <div className="text-center border-l border-r border-gray-200">
            <p className="text-3xl md:text-4xl font-black text-cac-blue">24-48hrs</p>
            <p className="text-gray-600 text-sm md:text-base font-medium mt-2">Average Processing</p>
          </div>
          <div className="text-center">
            <p className="text-3xl md:text-4xl font-black text-amber-500">98%</p>
            <p className="text-gray-600 text-sm md:text-base font-medium mt-2">Success Rate</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HowItWorks;
