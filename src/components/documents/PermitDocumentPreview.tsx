import React from 'react';
import { Printer, Download, FileSpreadsheet } from 'lucide-react';
import { RegionalPermitDoc, PermitTouristRow, PermitDriverRow } from '../../types';
import { printElement, exportElementAsHTML, exportToCSV } from '../../utils/exportUtils';

interface PermitDocumentPreviewProps {
  permit: RegionalPermitDoc;
  onPrint?: () => void;
}

export const PermitDocumentPreview: React.FC<PermitDocumentPreviewProps> = ({
  permit,
  onPrint,
}) => {
  const handlePrint = () => {
    if (onPrint) {
      onPrint();
    } else {
      printElement('printable-permit-doc', `Eritrea_Travel_Permit_${permit.permitNumber}`);
    }
  };

  const handleExportPDF = () => {
    exportElementAsHTML(
      'printable-permit-doc',
      `Eritrea_Travel_Permit_${permit.permitNumber}.html`,
      `Eritrea Regional Travel Permit - ${permit.permitNumber}`
    );
  };

  const handleExportManifestCSV = () => {
    const headers = [
      'Type',
      'Name',
      'Nationality / Vehicle Type',
      'Passport / Plate Number',
      'Sex / Driver License',
      'Tour Dates / Phone',
      'Tour Place',
    ];

    const touristData = touristRows.map((t) => [
      'Tourist Passenger',
      t.name || '',
      t.nationality || '',
      t.passportNumber || '',
      t.sex || '',
      t.tourDate || '',
      t.tourPlace || '',
    ]);

    const driverData = driverRows.map((d) => [
      'Licensed Driver / Vehicle',
      d.driverName || '',
      d.vehicleType || '',
      d.plateNumber || '',
      d.licenseNumber || '',
      d.phoneNumber || '',
      permit.zoneName || 'Eritrea Regional Zone',
    ]);

    exportToCSV(
      `Permit_Manifest_${permit.permitNumber}`,
      headers,
      [...touristData, ...driverData]
    );
  };

  // Build Tourist Manifest rows. If no real names are on file, leave the
  // rows blank rather than printing invented passengers on an official
  // regional travel permit.
  const touristRows: PermitTouristRow[] =
    permit.touristsManifest && permit.touristsManifest.length > 0
      ? permit.touristsManifest
      : (permit.touristNames || []).map((name, i) => ({
          name,
          nationality: 'Not recorded',
          passportNumber: (permit.touristPassports || [])[i] || 'Not recorded',
          sex: 'Not recorded',
          tourDate: `${permit.validFrom || ''} - ${permit.validTo || ''}`,
          tourPlace: permit.zoneName || '',
        }));

  const totalTouristDisplayRows = Math.max(4, touristRows.length);
  const renderedTouristRows = Array.from({ length: totalTouristDisplayRows }).map((_, idx) => {
    return (
      touristRows[idx] || {
        name: '',
        nationality: '',
        passportNumber: '',
        sex: '',
        tourDate: '',
        tourPlace: '',
      }
    );
  });

  // Build Driver Manifest rows. No real driver on file means blank rows
  // (handled by the padding below), not an invented crew.
  const driverRows: PermitDriverRow[] = permit.driversManifest && permit.driversManifest.length > 0
    ? permit.driversManifest
    : [];

  const totalDriverDisplayRows = Math.max(4, driverRows.length);
  const renderedDriverRows = Array.from({ length: totalDriverDisplayRows }).map((_, idx) => {
    return (
      driverRows[idx] || {
        driverName: '',
        phoneNumber: '',
        licenseNumber: '',
        vehicleType: '',
        plateNumber: '',
      }
    );
  });

  return (
    <div className="space-y-4">
      {/* Action Controls Bar */}
      <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-slate-200 shadow-xs text-slate-900">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-bold text-amber-800 font-mono">{permit.permitNumber}</span>
          <span className="text-[9px] uppercase px-2.5 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            {permit.status} Permit
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportManifestCSV}
            className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 hover:text-slate-900 text-xs font-semibold transition flex items-center gap-1 cursor-pointer shadow-xs"
            title="Export tourist and driver manifest to CSV"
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
            title="Print official permit letter"
          >
            <Printer className="w-3.5 h-3.5" /> Print Permit
          </button>
        </div>
      </div>

      {/* Official Permits Sheet (Exact match to Second Uploaded Document) */}
      <div
        id="printable-permit-doc"
        className="bg-white p-8 sm:p-12 rounded-[2rem] border border-slate-300 shadow-md text-slate-950 font-serif leading-relaxed max-w-3xl mx-auto space-y-6 select-text"
      >
        {/* Date on Top Right */}
        <div className="flex justify-end pt-2">
          <div className="text-sm font-semibold text-slate-950 flex items-center gap-1">
            <span>Date-</span>
            <span className="font-bold underline decoration-slate-400 underline-offset-4 px-3">
              {permit.letterDate || permit.issuedAt || new Date().toISOString().split('T')[0]}
            </span>
          </div>
        </div>

        {/* Recipient in Tigrinya */}
        <div className="space-y-1 text-sm font-bold text-slate-950 leading-snug">
          <p>ናብ፥- ሚኒስትሪ ቱሪዝም</p>
          <p>ማእከል ሓበሬታ</p>
        </div>

        {/* Body Paragraph in Tigrinya */}
        <p className="text-xs sm:text-sm text-slate-950 leading-relaxed text-justify">
          ትካልና ኬክያ ወኪል ጉዕዞ ሎሚምሽት ካብ ደገ ዝኣቱ ጋሻ ስለ ዘለና፡ ኣብ ውሽጢ ዓዲ ኣብ ዝጸንሕሉ እዋን ንዕኦም ናብ
          ዝተፈላለየ ናይ ዑደት ቦታታት ንምዝዋርን፡ መስሕብ በጻሕቲ ዝኾኑ ቱሪዝማዊ ጸጋታት ሃገር ናብ ዝኾኑን ኩሉ ንምንርኣይ፡
          ብወገንና ንዕኦም የዕግቦዩም ዝበልናዮ ንኤርትራ ድማ ኣብ ጽላት ቱሪዝም ኣታዊ ይፈጥር እዩ ናብ እንብሎ፡ ካብን ናብን ኣብ
          ምንቅስቓሶም ጀሚርካ፡ ኹሉ ኣወንታዊ ምትሕብባርኩም ከይፍለየና ብትሕትና ንሓትት። ዝርዝር ስም ኣጋይሽና መምስ መንነቶም
          ድማ ኣብ ታሕቲ ተጠቂሱ ኣሎ። ንትገብሩልና ምትሕብባር ኣቐዲምና ነመስግን።
        </p>

        {/* Table 1: Tourists Manifest */}
        <div className="border border-slate-900 rounded-none overflow-hidden">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-900 font-bold border-b border-slate-900 text-center">
                <th className="py-2 px-2 border-r border-slate-900 w-10">No</th>
                <th className="py-2 px-3 border-r border-slate-900 text-left">Name</th>
                <th className="py-2 px-2.5 border-r border-slate-900">Nationality</th>
                <th className="py-2 px-2.5 border-r border-slate-900">Passport Number</th>
                <th className="py-2 px-2 border-r border-slate-900 w-12">sex</th>
                <th className="py-2 px-2.5 border-r border-slate-900">Tour date</th>
                <th className="py-2 px-3">Tour Place</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {renderedTouristRows.map((row, idx) => {
                const hasData = Boolean(row.name);
                return (
                  <tr key={idx} className="h-9">
                    <td className="py-2 px-2 text-center border-r border-slate-900 font-bold text-slate-900">
                      {hasData ? idx + 1 : ''}
                    </td>
                    <td className="py-2 px-3 border-r border-slate-900 font-bold text-slate-950 font-serif">
                      {row.name}
                    </td>
                    <td className="py-2 px-2.5 border-r border-slate-900 text-center font-semibold text-slate-900">
                      {row.nationality}
                    </td>
                    <td className="py-2 px-2.5 border-r border-slate-900 text-center font-mono font-bold text-slate-950">
                      {row.passportNumber}
                    </td>
                    <td className="py-2 px-2 border-r border-slate-900 text-center font-semibold text-slate-900">
                      {row.sex}
                    </td>
                    <td className="py-2 px-2.5 border-r border-slate-900 text-center font-mono text-[11px] font-semibold text-slate-900">
                      {row.tourDate}
                    </td>
                    <td className="py-2 px-3 text-xs font-semibold text-slate-950">
                      {row.tourPlace}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Logistics Information with Underline Placeholders */}
        <div className="space-y-3.5 text-xs sm:text-sm text-slate-950 pt-2 font-serif">
          {/* Hotel */}
          <div className="flex items-baseline flex-wrap gap-1">
            <span className="font-bold">ተሓዚእሎም ዘሎ ሆቴል ፡</span>
            <span className="font-bold border-b border-slate-900 flex-1 min-w-[200px] px-2 font-sans">
              {permit.hotelName || 'Hotel Asmara Palace / Grand Dahlak Hotel (Massawa)'}
            </span>
          </div>

          {/* Agency */}
          <div className="flex items-baseline gap-2">
            <span className="font-bold">ናይ ዑደቶም ወኪል ጉዕዞ፥</span>
            <span className="font-bold tracking-wider font-sans">VISIT ERITREA TOURS & TRAVEL</span>
          </div>

          {/* Vehicle */}
          <div className="flex items-baseline flex-wrap gap-1">
            <span className="font-bold">መኪና፥</span>
            <span className="font-bold border-b border-slate-900 flex-1 min-w-[200px] px-2 font-sans">
              {permit.vehicleType || 'Toyota Land Cruiser 4WD (2 Vehicles)'}
            </span>
          </div>

          {/* Guide, Phone, ID */}
          <div className="flex items-baseline flex-wrap gap-y-2 gap-x-4">
            <div className="flex items-baseline gap-1">
              <span className="font-bold">መራሒ ዑደት፡</span>
              <span className="font-bold border-b border-slate-900 min-w-[140px] px-2 font-sans">
                {permit.leadGuideName || 'Yemane Tesfay'}
              </span>
            </div>

            <div className="flex items-baseline gap-1">
              <span className="font-bold">ቁጽሪ ተሌፎን ፡</span>
              <span className="font-bold border-b border-slate-900 min-w-[120px] px-2 font-sans">
                {permit.leadGuidePhone || '+291 7 123456'}
              </span>
            </div>

            <div className="flex items-baseline gap-1">
              <span className="font-bold">ID ፡</span>
              <span className="font-bold border-b border-slate-900 min-w-[100px] px-2 font-mono">
                {permit.leadGuideId || permit.guideLicenseNo || 'ERI-GD-8841'}
              </span>
            </div>
          </div>
        </div>

        {/* Table 2: Drivers & Vehicles Manifest */}
        <div className="pt-2">
          <div className="border border-slate-900 rounded-none overflow-hidden">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-900 font-bold border-b border-slate-900 text-center">
                  <th className="py-2 px-3 border-r border-slate-900 text-left">ስም መራሒ መኪና</th>
                  <th className="py-2 px-2.5 border-r border-slate-900">ቁጽሪ ስልኪ</th>
                  <th className="py-2 px-2.5 border-r border-slate-900">ቁጽሪ ታሴራ</th>
                  <th className="py-2 px-3 border-r border-slate-900">ዓይነት መኪና</th>
                  <th className="py-2 px-3">ቁጽሪ ሰሌዳ መኪና</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {renderedDriverRows.map((row, idx) => (
                  <tr key={idx} className="h-9">
                    <td className="py-2 px-3 border-r border-slate-900 font-bold text-slate-950 font-serif">
                      {row.driverName}
                    </td>
                    <td className="py-2 px-2.5 border-r border-slate-900 text-center font-mono font-semibold text-slate-900">
                      {row.phoneNumber}
                    </td>
                    <td className="py-2 px-2.5 border-r border-slate-900 text-center font-mono font-semibold text-slate-900">
                      {row.licenseNumber}
                    </td>
                    <td className="py-2 px-3 border-r border-slate-900 text-center font-semibold text-slate-900">
                      {row.vehicleType}
                    </td>
                    <td className="py-2 px-3 text-center font-mono font-bold text-slate-950">
                      {row.plateNumber}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Closing Salutation */}
        <div className="pt-6 flex justify-end">
          <p className="font-bold text-base tracking-wider text-slate-950 font-serif">
            ዓወት ንሓፋሽ !!!
          </p>
        </div>
      </div>
    </div>
  );
};

