import type { BlockData } from '@/lib/content-schema';
import { ContactForm } from './ContactForm';

export const FormKontak = ({ contact }: { contact: BlockData }) => {
  return (
    <section className="py-24 bg-[#0a192f] text-white">
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          
          {/* Left Column: Contact Info */}
          <div className="lg:col-span-5 flex flex-col gap-8">
            <div>
              <span className="block mb-2 text-xs font-semibold uppercase tracking-wider text-teal-400">Kontak & Sekretariat</span>
              <h2 className="text-4xl lg:text-5xl font-bold leading-tight mb-6">MULAI INISIATIF BERSAMA KAMI</h2>
              <p className="text-gray-400 text-sm leading-relaxed max-w-md">
                Sampaikan ide kemitraan, permohonan magang, proposal riset, atau ajakan diskusi lapangan. Tim koordinasi Living Lab Sungai Yogyakarta akan segera merespons.
              </p>
            </div>

            <div className="flex flex-col gap-6 mt-4">
              <div>
                <span className="text-[10px] tracking-wider text-gray-500 block mb-1">SUREL RESMI SEKRETARIAT</span>
                <a href={`mailto:${contact.email}`} className="break-all text-teal-400 hover:text-teal-300 font-semibold transition-colors">
                  {contact.email}
                </a>
              </div>
              <div>
                <span className="text-[10px] tracking-wider text-gray-500 block mb-1">PIKET RISET & LABORATORIUM</span>
                <p className="text-sm text-gray-300 leading-relaxed">
                  {contact.address}
                </p>
              </div>
              <div className="flex flex-wrap gap-x-12 gap-y-6">
                <div>
                  <span className="text-[10px] tracking-wider text-gray-500 block mb-1">TELEPON KANTOR</span>
                  <a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`} className="text-sm text-gray-300 hover:text-white">{contact.phone}</a>
                </div>
                <div>
                  <span className="text-[10px] tracking-wider text-gray-500 block mb-1">JAM LAYANAN</span>
                  <span className="text-sm text-gray-300">{contact.hours || "-"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Form */}
          <div className="lg:col-span-7">
            <div className="bg-white/5 border border-white/10 rounded-sm p-6 sm:p-8">
              <ContactForm />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};