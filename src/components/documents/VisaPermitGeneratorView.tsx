import { useOptions } from '../../lib/settings';
import React, { useState, useEffect } from 'react';
import {
  FileCheck2,
  ShieldAlert,
  Sparkles,
  Plus,
  FileText,
  Users,
  Building,
  Truck,
  UserCheck,
  Compass,
  CheckCircle2,
  Layers,
  MapPin,
  Calendar,
} from 'lucide-react';
import {
  TouristProfile,
  TourPackage,
  TourSchedule,
  VisaOnArrivalDoc,
  RegionalPermitDoc,
  Vehicle,
  Employee,
  HotelReservation,
  Hotel,
  PermitTouristRow,
  PermitDriverRow,
} from '../../types';
import { VoaDocumentPreview } from './VoaDocumentPreview';
import { PermitDocumentPreview } from './PermitDocumentPreview';

interface VisaPermitGeneratorViewProps {
  tourists: TouristProfile[];
  packages: TourPackage[];
  schedules: TourSchedule[];
  vehicles?: Vehicle[];
  employees?: Employee[];
  reservations?: HotelReservation[];
  hotels?: Hotel[];
  visaDocs: VisaOnArrivalDoc[];
  permits: RegionalPermitDoc[];
  onSaveVoADoc: (doc: VisaOnArrivalDoc) => void;
  onSavePermitDoc: (permit: RegionalPermitDoc) => void;
  /** Left out for everyone but the administrator: approving changes a stored document. */
  onApproveVoADoc?: (docId: string) => void;
  initialSelectedTouristId?: string;
  initialSelectedScheduleId?: string;
}

export const VisaPermitGeneratorView: React.FC<VisaPermitGeneratorViewProps> = ({
  tourists = [],
  packages = [],
  schedules = [],
  vehicles = [],
  employees = [],
  reservations = [],
  hotels = [],
  visaDocs = [],
  permits = [],
  onSaveVoADoc,
  onSavePermitDoc,
  onApproveVoADoc,
  initialSelectedTouristId,
  initialSelectedScheduleId,
}) => {
  const [activeDocType, setActiveDocType] = useState<'voa' | 'permit'>('voa');
  const [selectedVoa, setSelectedVoa] = useState<VisaOnArrivalDoc | null>(visaDocs[0] || null);
  const [selectedPermit, setSelectedPermit] = useState<RegionalPermitDoc | null>(permits[0] || null);

  // Form states for creating new VoA
  const [touristId, setTouristId] = useState(initialSelectedTouristId || tourists[0]?.id || '');
  const [tourPackageId, setTourPackageId] = useState(packages[0]?.id || '');
  const todayISO = new Date().toISOString().split('T')[0];
  const [letterDate, setLetterDate] = useState(todayISO);
  const [selectedSponsorOfficerId, setSelectedSponsorOfficerId] = useState(
    employees.find((e) => e.role === 'HR' || e.role === 'Admin')?.id || employees[0]?.id || ''
  );
  // Real travel dates, not a fixed placeholder -- these go on an official
  // document read by Immigration, so they default from the matching tour
  // schedule (or a sensible near-term window) and stay editable.
  const initialVoaSchedule = schedules.find((s) => s.tourPackageId === (packages[0]?.id || ''));
  const addDaysISO = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };
  const [arrivalDate, setArrivalDate] = useState(initialVoaSchedule?.startDate || addDaysISO(7));
  const [departureDate, setDepartureDate] = useState(initialVoaSchedule?.endDate || addDaysISO(14));
  const [voaScheduleId, setVoaScheduleId] = useState(initialVoaSchedule?.id || '');
  const [selectedVoaHotel, setSelectedVoaHotel] = useState(
    hotels[0] ? `${hotels[0].name} (${hotels[0].city})` : ''
  );
  // Ports of entry are maintained by the administrator in the Admin Control
  // Centre rather than fixed in this screen.
  const configuredPorts = useOptions('documents', 'entryPorts');
  const entryPorts = configuredPorts.length > 0
    ? configuredPorts
    : ['Asmara International Airport (ASM)', 'Massawa International Seaport', 'Assab Port Entry'];
  const [entryPort, setEntryPort] = useState('Asmara International Airport (ASM)');
  const [includeAllGroupMembers, setIncludeAllGroupMembers] = useState(true);

  // Guides and Drivers from Staff & HR
  const guideEmployees = (employees || []).filter(
    (e) => e && (e.role === 'Tour Guide' || (e.departmentName && e.departmentName.toLowerCase().includes('guide')))
  );
  const driverEmployees = (employees || []).filter(
    (e) =>
      e &&
      (e.role === 'Logistics Lead' ||
        e.role === 'Operations Manager' ||
        (e.departmentName && e.departmentName.toLowerCase().includes('fleet')) ||
        (e.departmentName && e.departmentName.toLowerCase().includes('operations')))
  );

  // Form states for creating new Regional Permit
  const [permitScheduleId, setPermitScheduleId] = useState(
    initialSelectedScheduleId || schedules[0]?.id || ''
  );
  const initialPermitSchedule = schedules.find((s) => s.id === (initialSelectedScheduleId || schedules[0]?.id));
  const initialPermitPackage = initialPermitSchedule
    ? packages.find((p) => p.id === initialPermitSchedule.tourPackageId)
    : undefined;
  const [permitTourPlace, setPermitTourPlace] = useState(
    Array.from(new Set((initialPermitPackage?.itinerary ?? []).map((i) => i.location))).join(' - ') ||
      initialPermitSchedule?.destination ||
      ''
  );
  const [permitHotel, setPermitHotel] = useState(hotels[0] ? `${hotels[0].name} (${hotels[0].city})` : '');

  // Selected Fleet & Staff for Permit -- these drive the real driver/guide/
  // vehicle identity that ends up printed on an official clearance document,
  // so they're seeded from the actually-selected record below, not a
  // hardcoded name a form left untouched would silently ship.
  const initialPermitVehicle = vehicles[0];
  const initialPermitDriver = driverEmployees[0] || employees[0];
  const initialPermitGuide =
    initialPermitSchedule && initialPermitSchedule.leadGuideName
      ? employees.find((e) => e.name === initialPermitSchedule.leadGuideName)
      : guideEmployees[0] || employees.find((e) => e.id !== initialPermitDriver?.id);

  const [selectedVehicleId, setSelectedVehicleId] = useState(initialPermitVehicle?.id || '');
  const [selectedDriverId, setSelectedDriverId] = useState(initialPermitDriver?.id || '');
  const [selectedGuideId, setSelectedGuideId] = useState(initialPermitGuide?.id || '');

  // Selected tourist IDs for Permit Manifest Table
  const [selectedTouristIdsForPermit, setSelectedTouristIdsForPermit] = useState<string[]>(
    tourists.slice(0, 4).map((t) => t.id)
  );

  // Driver details -- seeded from the vehicle's assigned driver first (matches
  // handleVehicleSelect below), falling back to the selected staff driver.
  const [permitDriverName, setPermitDriverName] = useState(
    initialPermitVehicle?.assignedDriverName || initialPermitDriver?.name || ''
  );
  const [permitDriverPhone, setPermitDriverPhone] = useState(
    initialPermitVehicle?.assignedDriverPhone || initialPermitDriver?.phone || ''
  );
  const [permitDriverLicense, setPermitDriverLicense] = useState(initialPermitVehicle?.driverLicenseNo || '');
  const [permitVehicleType, setPermitVehicleType] = useState(initialPermitVehicle?.name || '');
  const [permitPlate, setPermitPlate] = useState(initialPermitVehicle?.plateNumber || '');

  // Guide details
  const [permitGuideName, setPermitGuideName] = useState(
    initialPermitSchedule?.leadGuideName || initialPermitGuide?.name || ''
  );
  const [permitGuidePhone, setPermitGuidePhone] = useState(initialPermitGuide?.phone || '');
  const [permitGuideLicenseId, setPermitGuideLicenseId] = useState(
    initialPermitGuide ? `MOT-GD-${initialPermitGuide.id.replace('emp-', '00')}` : ''
  );

  // When selected tourist or package changes for VoA, auto-suggest hotel from active reservations
  useEffect(() => {
    if (touristId) {
      const matchRes = reservations.find((r) => r.touristId === touristId);
      if (matchRes) {
        setSelectedVoaHotel(`${matchRes.hotelName} (${matchRes.hotelCity})`);
      }
    }
  }, [touristId, reservations]);

  // When Vehicle changes, auto-fill plate and vehicle type
  const handleVehicleSelect = (vId: string) => {
    setSelectedVehicleId(vId);
    const v = vehicles.find((veh) => veh.id === vId);
    if (v) {
      setPermitVehicleType(v.name);
      setPermitPlate(v.plateNumber);
      if (v.assignedDriverName) {
        setPermitDriverName(v.assignedDriverName);
        if (v.assignedDriverPhone) setPermitDriverPhone(v.assignedDriverPhone);
        if (v.driverLicenseNo) setPermitDriverLicense(v.driverLicenseNo);
      }
    }
  };

  // When Driver changes from Staff & HR
  const handleDriverSelect = (empId: string) => {
    setSelectedDriverId(empId);
    const emp = employees.find((e) => e.id === empId);
    if (emp) {
      setPermitDriverName(emp.name);
      setPermitDriverPhone(emp.phone);
      // If employee has a driving license in onboarding or specialties
      const tasera = emp.onboardingData?.personal.drivingLicenseNo || `TS-${Math.floor(10000 + Math.random() * 90000)}`;
      setPermitDriverLicense(tasera);
    }
  };

  // When Tour Guide changes from Staff & HR
  const handleGuideSelect = (empId: string) => {
    setSelectedGuideId(empId);
    const emp = employees.find((e) => e.id === empId);
    if (emp) {
      setPermitGuideName(emp.name);
      setPermitGuidePhone(emp.phone);
      setPermitGuideLicenseId(`MOT-GD-${emp.id.replace('emp-', '00')}`);
    }
  };

  // When Tour Package changes for VoA, suggest the real dates and schedule
  // of a matching departure instead of leaving the previous package's dates in place.
  const handleVoaPackageSelect = (pkgId: string) => {
    setTourPackageId(pkgId);
    const matchingSchedule = schedules.find((s) => s.tourPackageId === pkgId);
    if (matchingSchedule) {
      setArrivalDate(matchingSchedule.startDate);
      setDepartureDate(matchingSchedule.endDate);
      setVoaScheduleId(matchingSchedule.id);
    } else {
      setVoaScheduleId('');
    }
  };

  // When Tour Schedule or Package changes for Permit
  const handleScheduleSelect = (schId: string) => {
    setPermitScheduleId(schId);
    const sch = schedules.find((s) => s.id === schId);
    if (sch) {
      const pkg = packages.find((p) => p.id === sch.tourPackageId);
      if (pkg) {
        // Extract itinerary locations
        const locations = Array.from(new Set((pkg.itinerary ?? []).map((i) => i.location))).join(' - ');
        setPermitTourPlace(locations || `${sch.destination} Scenic Route`);
      }
      // Auto-assign schedule's lead guide if present -- pulling their phone
      // and license along with the name so the three don't end up mismatched.
      if (sch.leadGuideName) {
        setPermitGuideName(sch.leadGuideName);
        const guide = employees.find((e) => e.name === sch.leadGuideName);
        if (guide) {
          setSelectedGuideId(guide.id);
          setPermitGuidePhone(guide.phone);
          setPermitGuideLicenseId(`MOT-GD-${guide.id.replace('emp-', '00')}`);
        }
      }
    }
  };

  // Toggle tourist inclusion in permit
  const toggleTouristForPermit = (tId: string) => {
    if (selectedTouristIdsForPermit.includes(tId)) {
      setSelectedTouristIdsForPermit(selectedTouristIdsForPermit.filter((id) => id !== tId));
    } else {
      setSelectedTouristIdsForPermit([...selectedTouristIdsForPermit, tId]);
    }
  };

  // VoA Generation Handler
  const handleCreateVoA = (e: React.FormEvent) => {
    e.preventDefault();
    const tourist = tourists.find((t) => t.id === touristId) || tourists[0];
    const pkg = packages.find((p) => p.id === tourPackageId) || packages[0];
    if (!tourist || !pkg) return;
    const officer = employees.find((e) => e.id === selectedSponsorOfficerId) || employees[0];

    // Build the tourist manifest rows
    const touristsForManifest = includeAllGroupMembers && tourists.length > 1
      ? [tourist, ...tourists.filter((t) => t.id !== tourist.id)]
      : [tourist];

    const manifestRows = touristsForManifest.map((t) => ({
      name: t.fullName,
      passportNo: t.passportNumber,
      gender: t.gender || 'Male',
      nationality: t.nationality,
      job: t.occupation || 'International Traveler',
    }));

    const newDoc: VisaOnArrivalDoc = {
      id: `voa-${Date.now().toString().slice(-4)}`,
      docNumber: `VE-VOA-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      touristId: tourist.id,
      touristName: tourist.fullName,
      passportNumber: tourist.passportNumber,
      passportExpiry: tourist.passportExpiry,
      gender: tourist.gender || 'Male',
      nationality: tourist.nationality,
      job: tourist.occupation || 'International Traveler',
      occupation: tourist.occupation,
      dateOfBirth: tourist.dateOfBirth,
      tourPackageTitle: pkg.title,
      tourScheduleId: voaScheduleId || undefined,
      arrivalDate,
      departureDate,
      entryPort,
      localSponsorName: 'EritreaVisit Tours & Travel',
      localSponsorLicense: 'LIC/TOUR/MOCT-88921-ET',
      hotelArrangements: selectedVoaHotel,
      issuanceStatus: 'Approved',
      generatedAt: letterDate,
      letterDate,
      officialNotes: `Official Tour Operator Sponsorship Guarantee Letter under Ministry of Tourism & Immigration directive. All local logistics, accommodation and security guaranteed by EritreaVisit Tours & Travel.`,
      embassyOrAuthority: 'ክፍሊ ኢሚግሬሽን ክፍሊ ዜግነትን ጨንፈር ቪዛ',
      signatoryName: officer ? officer.name : 'Helen Berhe',
      signatoryTitle: officer ? `${officer.role} · Consular Affairs` : 'Head of Consular & Compliance Affairs',
      touristsManifest: manifestRows,
    };

    onSaveVoADoc(newDoc);
    setSelectedVoa(newDoc);
  };

  // Regional Permit Generation Handler
  const handleCreatePermit = (e: React.FormEvent) => {
    e.preventDefault();
    const sch = schedules.find((s) => s.id === permitScheduleId) || schedules[0];
    const selectedTourists = (tourists || []).filter((t) => t && selectedTouristIdsForPermit.includes(t.id));
    const effectiveTourists = selectedTourists.length > 0 ? selectedTourists : tourists.slice(0, 3);

    const manifestRows: PermitTouristRow[] = effectiveTourists.map((t, index) => ({
      number: index + 1,
      name: t.fullName,
      fullName: t.fullName,
      nationality: t.nationality,
      passportNumber: t.passportNumber,
      passportNo: t.passportNumber,
      sex: t.gender || 'Male',
      tourDate: `${sch?.startDate || '18/08/2026'} - ${sch?.endDate || '25/08/2026'}`,
      tourPlace: permitTourPlace,
    }));

    const driversRows: PermitDriverRow[] = [
      {
        driverName: permitDriverName,
        phone: permitDriverPhone,
        phoneNumber: permitDriverPhone,
        licenseNumber: permitDriverLicense,
        taseraNo: permitDriverLicense,
        vehicleType: permitVehicleType,
        carType: permitVehicleType,
        plateNumber: permitPlate,
        carPlate: permitPlate,
      },
    ];

    // If there is a secondary vehicle in fleet, add as support
    if (vehicles.length > 1) {
      const secondVeh = vehicles[1];
      driversRows.push({
        driverName: secondVeh.assignedDriverName || 'Mebrahtu Ghebre',
        phone: secondVeh.assignedDriverPhone || '+291 7 556677',
        phoneNumber: secondVeh.assignedDriverPhone || '+291 7 556677',
        licenseNumber: secondVeh.driverLicenseNo || 'TS-44012',
        taseraNo: secondVeh.driverLicenseNo || 'TS-44012',
        vehicleType: secondVeh.name,
        carType: secondVeh.name,
        plateNumber: secondVeh.plateNumber,
        carPlate: secondVeh.plateNumber,
      });
    }

    const newPermit: RegionalPermitDoc = {
      id: `pmt-${Date.now().toString().slice(-4)}`,
      permitNumber: `PERMIT-MOT-2026-${Math.floor(100 + Math.random() * 900)}`,
      zoneName: permitTourPlace,
      zoneType: 'Heritage Park',
      tourScheduleId: sch?.id || 'sch-001',
      tourPackageTitle: sch?.tourTitle || 'Eritrean Expeditions Itinerary',
      leadGuideName: permitGuideName,
      leadGuidePhone: permitGuidePhone,
      leadGuideId: permitGuideLicenseId,
      guideLicenseNo: permitGuideLicenseId,
      touristNames: effectiveTourists.map((t) => t.fullName),
      touristPassports: effectiveTourists.map((t) => t.passportNumber),
      validFrom: sch?.startDate || '18/08/2026',
      validTo: sch?.endDate || '25/08/2026',
      vehiclePlate: permitPlate,
      vehicleType: permitVehicleType,
      hotelName: permitHotel,
      authorityOffice: 'ሚኒስትሪ ቱሪዝም ማእከል ሓበሬታ (Ministry of Tourism Clearance)',
      status: 'Active',
      specialClearanceCode: `CLR-${Date.now().toString().slice(-6)}`,
      emergencyRadioFreq: '146.520 MHz (VHF Ch. 4)',
      issuedAt: letterDate,
      letterDate,
      touristsManifest: manifestRows,
      driversManifest: driversRows,
    };

    onSavePermitDoc(newPermit);
    setSelectedPermit(newPermit);
  };

  return (
    <div id="visa-permit-generator-container" className="space-y-6 pb-12 text-slate-900">
      {/* Top Banner */}
      <div className="p-6 sm:p-8 rounded-[2rem] bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl sm:text-3xl font-serif text-slate-900 italic font-bold">
              Consular VoA & Travel Permits Hub
            </h2>
            <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-mono font-semibold">
              Cross-Module Integrated
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-medium max-w-2xl">
            Seamlessly generate official Visa on Arrival (VoA) Recommendation Letters and Ministry of Tourism Regional Travel Permits with synchronized live data from Tourist Profiles, Tour Itineraries, Transport Fleet, Staff & HR, and Hotel Reservations.
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex items-center p-1 rounded-full bg-slate-100 border border-slate-200 text-xs shrink-0">
          <button
            onClick={() => setActiveDocType('voa')}
            className={`px-5 py-2 rounded-full font-semibold transition flex items-center gap-2 cursor-pointer ${
              activeDocType === 'voa'
                ? 'bg-white text-blue-900 font-bold border border-blue-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4 text-blue-600" />
            <span>Visa on Arrival (VoA)</span>
          </button>
          <button
            onClick={() => setActiveDocType('permit')}
            className={`px-5 py-2 rounded-full font-semibold transition flex items-center gap-2 cursor-pointer ${
              activeDocType === 'permit'
                ? 'bg-white text-slate-950 font-bold border border-slate-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-emerald-700" />
            <span>Regional Travel Permits</span>
          </button>
        </div>
      </div>

      {tourists.length === 0 || packages.length === 0 ? (
        <div className="p-10 rounded-[2rem] bg-white border border-slate-200 shadow-xs text-center">
          <Users className="w-10 h-10 mx-auto text-slate-300 mb-3" />
          <p className="text-sm font-semibold text-slate-700">
            {tourists.length === 0
              ? 'Add a traveler before generating a VoA letter or travel permit.'
              : 'Add a tour package before generating a VoA letter or travel permit.'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            These are official documents built from a real traveler and tour package on file.
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Generator Form & History */}
        <div className="lg:col-span-5 space-y-6">
          {activeDocType === 'voa' ? (
            /* VoA Generator Form */
            <div className="p-6 rounded-[2rem] bg-white border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200">
                    <FileCheck2 className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-serif italic text-slate-900 font-bold">
                    Official VoA Letter Generator
                  </h3>
                </div>
                <div className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
                  Immigration & Consular Directive
                </div>
              </div>

              <form onSubmit={handleCreateVoA} className="space-y-3.5 text-xs">
                {/* 1. Tourist Profile Selector */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-blue-600" />
                    1. Tourist Profile * (Autofills Passport, Gender, Nationality, Job)
                  </label>
                  <select
                    value={touristId}
                    onChange={(e) => setTouristId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:ring-1 focus:ring-blue-500"
                  >
                    {tourists.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName} ({t.nationality} · {t.gender || 'Male'} · {t.occupation || 'Tourist'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Selected Tourist Demographic Data Bound Card */}
                {(() => {
                  const curr = tourists.find((t) => t.id === touristId) || tourists[0];
                  return curr ? (
                    <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1.5 text-[11px]">
                      <span className="font-bold text-blue-800 block uppercase tracking-wider text-[10px]">
                        Bound Profile Demographics
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-800">
                        <div>
                          <span className="text-slate-400 block text-[9px] uppercase font-bold">Passport No.</span>
                          <span className="font-mono font-bold text-slate-900">{curr.passportNumber}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[9px] uppercase font-bold">Expiry</span>
                          <span className="font-mono text-slate-700">{curr.passportExpiry}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[9px] uppercase font-bold">Nationality</span>
                          <span className="font-semibold text-slate-800">{curr.nationality}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[9px] uppercase font-bold">Occupation</span>
                          <span className="font-medium truncate block">{curr.occupation || 'Traveler'}</span>
                        </div>
                      </div>
                    </div>
                  ) : null;
                })()}

                {/* 2. Tour Package Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-amber-600" />
                      2. Tour Package
                    </label>
                    <select
                      value={tourPackageId}
                      onChange={(e) => handleVoaPackageSelect(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white"
                    >
                      {packages.map((pkg) => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.title} ({pkg.durationDays}d)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      Letter Issue Date
                    </label>
                    <input
                      type="date"
                      value={letterDate}
                      onChange={(e) => setLetterDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Arrival Date</label>
                    <input
                      type="date"
                      value={arrivalDate}
                      onChange={(e) => setArrivalDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Departure Date</label>
                    <input
                      type="date"
                      value={departureDate}
                      onChange={(e) => setDepartureDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:bg-white"
                    />
                  </div>
                </div>

                {/* 3. Hotel Accommodations & Entry Port */}
                <div className="space-y-2 p-3 rounded-xl bg-amber-50/60 border border-amber-200">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-900 flex items-center gap-1.5 text-xs">
                      <Building className="w-3.5 h-3.5 text-amber-700" />
                      3. Hotel Accommodation (From Hotel Reservations)
                    </span>
                    <span className="text-[10px] font-mono text-amber-800 font-semibold bg-white px-2 py-0.5 rounded-full border border-amber-200">
                      Lodging Sync
                    </span>
                  </div>

                  <input
                    type="text"
                    value={selectedVoaHotel}
                    onChange={(e) => setSelectedVoaHotel(e.target.value)}
                    placeholder="e.g. Hotel Asmara Palace & Grand Dahlak Hotel"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-amber-200 text-xs font-medium text-slate-900 focus:outline-hidden"
                  />

                  {hotels.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      <span className="text-[10px] text-amber-800 font-medium self-center mr-1">Quick Select:</span>
                      {hotels.slice(0, 3).map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => setSelectedVoaHotel(`${h.name} (${h.city})`)}
                          className="px-2 py-0.5 rounded bg-white hover:bg-amber-100 text-amber-900 text-[10px] font-semibold border border-amber-200 cursor-pointer"
                        >
                          {h.name.split(' ')[0]} {h.city}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. Entry Port & Consular Officer */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Entry Port of Arrival</label>
                    <select
                      value={entryPort}
                      onChange={(e) => setEntryPort(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white"
                    >
                      {entryPorts.map((port) => (
                        <option key={port} value={port}>
                          {port}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-purple-600" />
                      Signatory Officer (Staff & HR)
                    </label>
                    <select
                      value={selectedSponsorOfficerId}
                      onChange={(e) => setSelectedSponsorOfficerId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white"
                    >
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} ({emp.role})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Include Group Checkbox */}
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="checkbox"
                    id="includeGroup"
                    checked={includeAllGroupMembers}
                    onChange={(e) => setIncludeAllGroupMembers(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <label htmlFor="includeGroup" className="text-[11px] font-semibold text-slate-800 cursor-pointer">
                    Populate all registered group tourists into table ({tourists.length} travelers)
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-blue-700 hover:bg-blue-800 text-white font-bold uppercase tracking-wider text-xs shadow-sm hover:shadow transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Generate Official VoA Letter
                </button>
              </form>
            </div>
          ) : (
            /* Regional Permits Generator Form */
            <div className="p-6 rounded-[2rem] bg-white border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300">
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-serif italic text-slate-900 font-bold">
                    Travel Permits Generator
                  </h3>
                </div>
                <div className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-300">
                  State of Eritrea MOT Clearances
                </div>
              </div>

              <form onSubmit={handleCreatePermit} className="space-y-3.5 text-xs">
                {/* 1. Tour Schedule / Itinerary */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-emerald-700" />
                    1. Tour Schedule & Itinerary
                  </label>
                  <select
                    value={permitScheduleId}
                    onChange={(e) => handleScheduleSelect(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white"
                  >
                    {schedules.map((sch) => (
                      <option key={sch.id} value={sch.id}>
                        {sch.tourTitle} ({sch.startDate} - {sch.endDate})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tour Place Route */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Authorized Destinations Manifest (Tour Place across Zobas)
                  </label>
                  <input
                    type="text"
                    value={permitTourPlace}
                    onChange={(e) => setPermitTourPlace(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:bg-white"
                  />
                </div>

                {/* 2. Tourist Manifest Checkbox Selection for Table 1 */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 block text-[11px] flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-blue-600" />
                      2. Tourist Manifest (Table 1 - {selectedTouristIdsForPermit.length} Travelers Selected)
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedTouristIdsForPermit(tourists.map((t) => t.id))}
                      className="text-[10px] text-blue-600 font-bold hover:underline cursor-pointer"
                    >
                      Select All ({tourists.length})
                    </button>
                  </div>

                  <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                    {tourists.map((t) => {
                      const isSelected = selectedTouristIdsForPermit.includes(t.id);
                      return (
                        <div
                          key={t.id}
                          onClick={() => toggleTouristForPermit(t.id)}
                          className={`p-2 rounded-lg border text-[11px] cursor-pointer flex items-center justify-between transition ${
                            isSelected
                              ? 'bg-blue-50/80 border-blue-300 text-blue-950 font-semibold'
                              : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="rounded text-blue-600 pointer-events-none"
                            />
                            <span>{t.fullName}</span>
                            <span className="text-[10px] text-slate-400 font-mono">({t.nationality})</span>
                          </div>
                          <span className="font-mono text-[10px] text-slate-500">{t.passportNumber}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Transport & Fleet Link (Table 2) */}
                <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-900 block text-[11px] flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-purple-700" />
                      3. Transport Fleet & Driver (Table 2 Manifest)
                    </span>
                    <span className="text-[10px] font-mono text-purple-800 font-semibold bg-white px-2 py-0.5 rounded-full border border-purple-200">
                      Fleet Sync
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-purple-900 block mb-0.5">
                        Select Fleet Vehicle (መኪና)
                      </label>
                      <select
                        value={selectedVehicleId}
                        onChange={(e) => handleVehicleSelect(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-purple-200 text-xs font-semibold text-slate-900"
                      >
                        {vehicles.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} ({v.plateNumber})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-purple-900 block mb-0.5">
                        Select Driver (Staff & HR)
                      </label>
                      <select
                        value={selectedDriverId}
                        onChange={(e) => handleDriverSelect(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-purple-200 text-xs font-semibold text-slate-900"
                      >
                        {driverEmployees.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name} ({emp.phone})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span className="text-slate-500 block text-[9px] uppercase font-semibold">Driver License (ታሴራ)</span>
                      <input
                        type="text"
                        value={permitDriverLicense}
                        onChange={(e) => setPermitDriverLicense(e.target.value)}
                        className="w-full px-2 py-1 rounded-md bg-white border border-purple-200 text-xs font-mono text-slate-900"
                      />
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[9px] uppercase font-semibold">Vehicle Plate (ሰሌዳ)</span>
                      <input
                        type="text"
                        value={permitPlate}
                        onChange={(e) => setPermitPlate(e.target.value)}
                        className="w-full px-2 py-1 rounded-md bg-white border border-purple-200 text-xs font-mono font-bold text-slate-900"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Tour Guide & Base Hotel */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                      4. MOT Certified Guide
                    </label>
                    <select
                      value={selectedGuideId}
                      onChange={(e) => handleGuideSelect(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white"
                    >
                      {guideEmployees.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.phone})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-amber-700" />
                      Base Hotel Lodging
                    </label>
                    <input
                      type="text"
                      value={permitHotel}
                      onChange={(e) => setPermitHotel(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:bg-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-emerald-800 hover:bg-emerald-700 text-white font-bold uppercase tracking-wider text-xs shadow-sm hover:shadow transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Generate Official Travel Permit
                </button>
              </form>
            </div>
          )}

          {/* Past Documents List */}
          <div className="p-6 rounded-[2rem] bg-white border border-slate-200 shadow-xs space-y-3">
            <h4 className="text-xs font-mono text-slate-800 uppercase tracking-widest font-bold">
              {activeDocType === 'voa' ? 'Recent VoA Letters' : 'Issued Regional Permits'}
            </h4>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {activeDocType === 'voa'
                ? (visaDocs || []).map((doc) => (
                    <div
                      key={doc.id}
                      onClick={() => setSelectedVoa(doc)}
                      className={`p-3.5 rounded-2xl border text-xs cursor-pointer transition flex items-center justify-between ${
                        selectedVoa?.id === doc.id
                          ? 'border-blue-400 bg-blue-50/70 shadow-xs'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-serif font-bold text-slate-900">{doc.touristName}</span>
                          <span className="text-[10px] font-mono text-slate-500">({doc.nationality})</span>
                        </div>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">{doc.docNumber}</p>
                      </div>
                      <span
                        className={`text-[9px] uppercase px-2 py-0.5 rounded-full font-bold ${
                          doc.issuanceStatus === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-purple-100 text-purple-800 border border-purple-200'
                        }`}
                      >
                        {doc.issuanceStatus}
                      </span>
                    </div>
                  ))
                : (permits || []).map((pmt) => (
                    <div
                      key={pmt.id}
                      onClick={() => setSelectedPermit(pmt)}
                      className={`p-3.5 rounded-2xl border text-xs cursor-pointer transition flex items-center justify-between ${
                        selectedPermit?.id === pmt.id
                          ? 'border-emerald-400 bg-emerald-50/70 shadow-xs'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <div>
                        <div className="font-serif font-bold text-slate-900">{pmt.zoneName.split('-')[0]}</div>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">{pmt.permitNumber}</p>
                      </div>
                      <span className="text-[9px] uppercase font-bold text-emerald-800 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-full">
                        {pmt.status}
                      </span>
                    </div>
                  ))}
            </div>
          </div>
        </div>

        {/* Right Column (7 Cols): Live High-Fidelity Document Preview */}
        <div className="lg:col-span-7">
          {activeDocType === 'voa' ? (
            selectedVoa ? (
              <VoaDocumentPreview
                doc={selectedVoa}
                onApprove={onApproveVoADoc ? () => onApproveVoADoc(selectedVoa.id) : undefined}
              />
            ) : (
              <div className="p-12 text-center text-slate-500 bg-white rounded-[2rem] border border-slate-200 font-medium">
                Select or generate a VoA letter to preview.
              </div>
            )
          ) : selectedPermit ? (
            <PermitDocumentPreview permit={selectedPermit} />
          ) : (
            <div className="p-12 text-center text-slate-500 bg-white rounded-[2rem] border border-slate-200 font-medium">
              Select or generate a permit to preview.
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
};
