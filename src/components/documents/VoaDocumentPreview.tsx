import React from 'react';
import { Printer, CheckCircle2, Globe, Mail, MapPin, Phone, Download, FileSpreadsheet } from 'lucide-react';
import { VisaOnArrivalDoc, VoaTouristRow } from '../../types';
import { printElement, exportElementAsHTML, exportToCSV } from '../../utils/exportUtils';

interface VoaDocumentPreviewProps {
  doc: VisaOnArrivalDoc;
  onPrint?: () => void;
  onApprove?: () => void;
}

export const VoaDocumentPreview: React.FC<VoaDocumentPreviewProps> = ({
  doc,
  onPrint,
  onApprove,
}) => {
  const handlePrint = () => {
    if (onPrint) {
      onPrint();
    } else {
      printElement('printable-voa-letter', `EritreaVisit_VoA_${doc.docNumber}`);
    }
  };

  const handleExportPDF = () => {
    exportElementAsHTML(
      'printable-voa-letter',
      `EritreaVisit_VoA_${doc.docNumber}.html`,
      `EritreaVisit Visa on Arrival - ${doc.docNumber}`
    );
  };

  const handleExportManifestCSV = () => {
    const headers = ['Row #', 'Full Name', 'Passport No', 'Gender', 'Nationality', 'Job / Occupation'];
    const rows = touristRows.map((t, idx) => [
      idx + 1,
      t.name || '',
      t.passportNo || '',
      t.gender || '',
      t.nationality || '',
      t.job || '',
    ]);

    exportToCSV(`VoA_Manifest_${doc.docNumber}`, headers, rows);
  };

  // Build the list of tourists from manifest or single tourist profile. If
  // neither is on file, say so plainly rather than printing a made-up name
  // on what is an official immigration document.
  const touristRows: VoaTouristRow[] =
    doc.touristsManifest && doc.touristsManifest.length > 0
      ? doc.touristsManifest
      : [
          {
            name: doc.touristName || 'Not recorded',
            passportNo: doc.passportNumber || 'Not recorded',
            gender: doc.gender || 'Not recorded',
            nationality: doc.nationality || 'Not recorded',
            job: doc.job || doc.occupation || 'Not recorded',
          },
        ];

  // Fill up to 5 rows so the form matches the visual template exactly
  const totalDisplayRows = Math.max(5, touristRows.length);
  const rowsToRender = Array.from({ length: totalDisplayRows }).map((_, index) => {
    return (
      touristRows[index] || {
        name: '',
        passportNo: '',
        gender: '',
        nationality: '',
        job: '',
      }
    );
  });

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-slate-200 shadow-xs text-slate-900">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-bold text-amber-800 font-mono">{doc.docNumber}</span>
          <span
            className={`text-[9px] uppercase px-2.5 py-0.5 rounded-full font-bold ${
              doc.issuanceStatus === 'Approved'
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : doc.issuanceStatus === 'Issued'
                ? 'bg-purple-100 text-purple-800 border border-purple-200'
                : 'bg-amber-100 text-amber-800 border border-amber-200'
            }`}
          >
            Status: {doc.issuanceStatus}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onApprove && doc.issuanceStatus === 'Draft' && (
            <button
              onClick={onApprove}
              className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Sign
            </button>
          )}
          <button
            onClick={handleExportManifestCSV}
            className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 hover:text-slate-900 text-xs font-semibold transition flex items-center gap-1 cursor-pointer shadow-xs"
            title="Export tourist manifest to CSV spreadsheet"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Manifest CSV
          </button>
          <button
            onClick={handleExportPDF}
            className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 hover:text-slate-900 text-xs font-semibold transition flex items-center gap-1 cursor-pointer shadow-xs"
            title="Download standalone HTML document for offline printing or PDF saving"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" /> Download HTML/PDF
          </button>
          <button
            onClick={handlePrint}
            className="px-3.5 py-1.5 rounded-full bg-brand-500 hover:bg-brand-600 text-slate-950 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
            title="Print official letterhead directly"
          >
            <Printer className="w-3.5 h-3.5" /> Print Letter
          </button>
        </div>
      </div>

      {/* Official EritreaVisit VOA Letterhead Sheet (Exact match to First Uploaded Document) */}
      <div
        id="printable-voa-letter"
        className="bg-white p-8 sm:p-12 rounded-[2rem] border border-slate-200 shadow-md text-slate-900 leading-relaxed max-w-3xl mx-auto space-y-7 select-text relative"
      >
        {/* Top Header Bar & Branding */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4 pb-2">
            {/* EritreaVisit Logo & Subtitle */}
            <div className="flex items-center gap-3">
              {/* Stylized Logo mark */}
              <div className="flex items-center">
                <div className="relative flex items-center justify-center">
                  <span className="text-xl sm:text-2xl font-black tracking-tight text-[#068CC8]">
                    ERITREA
                  </span>
                  <span className="text-xl sm:text-2xl font-black tracking-tight text-[#B8162B] ml-0.5">
                    VISIT
                  </span>
                </div>
              </div>

              <div className="border-l border-slate-300 pl-3">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#068CC8]">
                  Eritrea<span className="text-[#B8162B]">Visit</span>
                </h1>
                <p className="text-[10px] text-slate-600 font-semibold tracking-tight -mt-0.5">
                  Operated by EritreaVisit Tours & Travel
                </p>
                <p className="text-[8px] uppercase tracking-[0.2em] text-[#068CC8] font-bold">
                  TRAVEL | EXPLORE | EXPERIENCE
                </p>
              </div>
            </div>

            {/* Asmara Landmarks Silhouette Illustration Banner */}
            <div className="hidden sm:flex items-center gap-1.5 opacity-85 shrink-0">
              <svg className="h-14 w-48 text-slate-400" viewBox="0 0 240 70" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Sky & Sun Glow */}
                <circle cx="120" cy="30" r="22" fill="#FBCBB7" opacity="0.6" />
                {/* Fiat Tagliero Wings (Futurist landmark) */}
                <path d="M10 52 L35 44 L60 52 L55 58 L35 52 L15 58 Z" fill="#93A5B4" />
                <rect x="32" y="44" width="6" height="18" fill="#67798A" />
                {/* Asmara Cathedral Campanile / Bell Tower */}
                <rect x="92" y="15" width="12" height="47" fill="#B73114" opacity="0.75" />
                <polygon points="98,6 90,15 106,15" fill="#922A17" />
                <rect x="96" y="24" width="4" height="6" fill="#FDE7DD" />
                {/* Cinema Impero / Central Boulevard Facade */}
                <rect x="110" y="32" width="42" height="30" fill="#C8D4DE" />
                <rect x="114" y="36" width="6" height="8" fill="#4E6070" />
                <rect x="124" y="36" width="6" height="8" fill="#4E6070" />
                <rect x="134" y="36" width="6" height="8" fill="#4E6070" />
                <rect x="144" y="36" width="6" height="8" fill="#4E6070" />
                {/* Palms & Flora */}
                <path d="M72 62 Q75 42 78 62 M78 46 L70 42 M78 46 L86 42 M78 42 L72 36 M78 42 L84 36" stroke="#059070" strokeWidth="2" strokeLinecap="round" />
                <path d="M165 62 Q168 45 171 62 M171 49 L163 45 M171 49 L179 45" stroke="#059070" strokeWidth="2" strokeLinecap="round" />
                {/* Ground line */}
                <line x1="0" y1="62" x2="240" y2="62" stroke="#068CC8" strokeWidth="2" />
              </svg>
            </div>
          </div>

          {/* Decorative Colored Bar (Sky Blue to Orange Accent) */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#068CC8] via-[#45C8F8] to-[#EF5423] rounded-full" />
        </div>

        {/* Date Line on Top Right */}
        <div className="flex justify-end pt-1">
          <div className="text-sm font-semibold text-slate-900 font-serif flex items-center gap-1">
            <span>Date-</span>
            <span className="font-bold font-sans underline decoration-slate-400 underline-offset-4 px-2">
              {doc.letterDate || doc.generatedAt || new Date().toISOString().split('T')[0]}
            </span>
          </div>
        </div>

        {/* Official Recipient (Tigrinya) */}
        <div className="space-y-1 text-sm font-bold text-slate-950 font-serif">
          <p className="leading-snug text-base">ናብ ክፍሊ ኢሚግሬሽን ክፍሊ ዜግነትን</p>
          <p className="leading-snug text-base">ጨንፈር ቪዛ</p>
        </div>

        {/* Body Paragraphs in Tigrinya */}
        <div className="space-y-4 text-xs sm:text-sm text-slate-950 font-serif leading-relaxed text-justify">
          <p>
            ሰላምታ ብምቕዳም ብትካልና ኬኪያ ትራቨልን ቱርን ኤጀንሲ ተመሪሖም ዑደት ክገብሩ ዝሓተቱ
            ግዱሳት በጻሕቲ ሃገር ኣብዚ ሕጂ እዋን ኣብ ዙረት ዝርከቡ ኮይኖም ፡ ኣብ ኤርትራ ዘለዎም ኣድናቆት
            ብምግላጽ ዑደት ክገብሩ ስለዝመደቡ Visa on Arrival ክፍቐደሎም ብትሕትና ንሓትት።
          </p>

          <p>
            ቀንዲ ምኽንያት መሕተቲ VOA ኣብ ዑደት ስለ ዝርከቡ ኣብ ኤርትራ ናይ ምምጻእ መደቦም ኣብዚ
            ቀረባ ድማ ስለ ዝኾነ፥ ኤምባሲ ኤርትራ ኣመልኪቶም ቪዛ ክረኽቡ ናይ ግዜ ሕጽረት ስለ ዘለዎም ቤት
            ጽሕፈት ኢሚግሬሽን ክፍሊ ዜግነት ጨንፈር ቪዛ ናይ ኣገልግሎት VISA ON ARRIVAL ክወሃቦም
            ብትሕትና ንሓትት።
          </p>
        </div>

        {/* Passenger Manifest Table (Filled from Tourist Profile) */}
        <div className="pt-2">
          <div className="border border-[#7FB4CE] rounded-none overflow-hidden">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-[#D9F3FE] text-slate-900 font-bold border-b border-[#7FB4CE] text-center">
                  <th className="py-2.5 px-2 border-r border-[#7FB4CE] w-12">No.</th>
                  <th className="py-2.5 px-3 border-r border-[#7FB4CE] text-left">Name</th>
                  <th className="py-2.5 px-3 border-r border-[#7FB4CE]">Passport No.</th>
                  <th className="py-2.5 px-2 border-r border-[#7FB4CE] w-20">Gender</th>
                  <th className="py-2.5 px-3 border-r border-[#7FB4CE]">Nationality</th>
                  <th className="py-2.5 px-3">Job</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7FB4CE]">
                {rowsToRender.map((row, idx) => {
                  const hasData = Boolean(row.name);
                  return (
                    <tr
                      key={idx}
                      className={idx % 2 === 0 ? 'bg-white' : 'bg-[#EEFAFF]/60'}
                    >
                      <td className="py-2.5 px-2 text-center border-r border-[#7FB4CE] font-bold text-slate-900">
                        {hasData ? idx + 1 : ''}
                      </td>
                      <td className="py-2.5 px-3 border-r border-[#7FB4CE] font-bold text-slate-950 font-serif">
                        {row.name}
                      </td>
                      <td className="py-2.5 px-3 border-r border-[#7FB4CE] text-center font-mono font-bold text-slate-950">
                        {row.passportNo}
                      </td>
                      <td className="py-2.5 px-2 border-r border-[#7FB4CE] text-center font-semibold text-slate-900">
                        {row.gender}
                      </td>
                      <td className="py-2.5 px-3 border-r border-[#7FB4CE] text-center font-semibold text-slate-900">
                        {row.nationality}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-950">
                        {row.job}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Closing in Tigrinya */}
        <div className="pt-3 space-y-6">
          <p className="text-sm font-bold text-slate-950 font-serif">
            ብዝግበረልና ምትሕብባር ኣቐዲምና ነምስግን።
          </p>

          <div className="flex flex-col items-end text-right space-y-1 text-slate-950 font-serif">
            <p className="font-bold text-base tracking-wide">ዓወት ንሓፋሽ!</p>
            <p className="font-bold text-sm text-slate-900">ከክያ ቱርን ትራቨል ኤጀንሲ</p>
          </div>
        </div>

        {/* Official Footer Banner with EritreaVisit Contact Details */}
        <div className="pt-8 space-y-2.5">
          {/* Decorative Divider */}
          <div className="h-1 w-full bg-gradient-to-r from-[#068CC8] via-[#45C8F8] to-[#EF5423] rounded-full" />

          {/* Contact Bar */}
          <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4 text-[11px] text-slate-700 font-sans font-medium px-1">
            <div className="flex items-center gap-1.5 text-[#068CC8]">
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span className="font-bold">Eritreavisit.com</span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-700">
              <Mail className="w-3.5 h-3.5 text-[#068CC8] shrink-0" />
              <span>tours@eritreavisit.com</span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-700">
              <MapPin className="w-3.5 h-3.5 text-[#068CC8] shrink-0" />
              <span>Maryam Gimbi Street Asmara, Eritrea</span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-700 font-bold">
              <Phone className="w-3.5 h-3.5 text-[#068CC8] shrink-0" />
              <span>Tel- +291 112831</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
