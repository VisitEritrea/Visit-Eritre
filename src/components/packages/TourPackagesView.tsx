import React, { useState } from 'react';
import {
  Compass,
  Plus,
  Search,
  Calendar,
  DollarSign,
  Users,
  MapPin,
  Clock,
  CheckCircle2,
  Sparkles,
  Mountain,
  FileText,
  ShieldCheck,
  Edit3,
  Layers,
  ArrowRight,
  Utensils,
  Building,
  RefreshCw,
  Truck,
} from 'lucide-react';
import {
  TourPackage,
  TourActivity,
  ItineraryItem,
  TourSchedule,
  TouristProfile,
  Hotel,
  Employee,
  Vehicle,
  TourBooking,
} from '../../types';
import { BRAND } from '../../../shared/brand';
import { AddEditPackageModal } from './AddEditPackageModal';
import { DayItineraryBuilderModal } from './DayItineraryBuilderModal';
import { ActivityCatalogModal } from './ActivityCatalogModal';
import { NewTourBookingModal } from './NewTourBookingModal';

interface TourPackagesViewProps {
  packages: TourPackage[];
  activities: TourActivity[];
  tourists?: TouristProfile[];
  hotels?: Hotel[];
  employees?: Employee[];
  vehicles?: Vehicle[];
  tourBookings?: TourBooking[];
  /** Only the administrator may change a package that is already saved. */
  canEdit?: boolean;
  onAddPackage: (pkg: TourPackage) => void;
  onUpdatePackage: (pkg: TourPackage) => void;
  onSaveItinerary: (packageId: string, itinerary: ItineraryItem[]) => void;
  onAddActivity: (activity: TourActivity) => void;
  onScheduleDeparture?: (pkg: TourPackage) => void;
  onReserveHotelForPackage?: (pkg: TourPackage) => void;
  onAddTourBooking?: (booking: TourBooking) => void;
}

export const TourPackagesView: React.FC<TourPackagesViewProps> = ({
  packages = [],
  activities = [],
  tourists = [],
  hotels = [],
  employees = [],
  vehicles = [],
  tourBookings = [],
  canEdit = false,
  onAddPackage,
  onUpdatePackage,
  onSaveItinerary,
  onAddActivity,
  onScheduleDeparture,
  onReserveHotelForPackage,
  onAddTourBooking,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [isAddPackageOpen, setIsAddPackageOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<TourPackage | null>(null);
  const [activeItineraryPackage, setActiveItineraryPackage] = useState<TourPackage | null>(null);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [expandedItineraryPkgId, setExpandedItineraryPkgId] = useState<string | null>(null);
  const [isNewTourBookingOpen, setIsNewTourBookingOpen] = useState(false);

  const regions = Array.from(new Set(packages.map((p) => p.region)));

  const filteredPackages = packages.filter((pkg) => {
    const matchesRegion = selectedRegion === 'all' || pkg.region === selectedRegion;
    const matchesDifficulty = selectedDifficulty === 'all' || pkg.difficulty === selectedDifficulty;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      pkg.title.toLowerCase().includes(q) ||
      pkg.destination.toLowerCase().includes(q) ||
      pkg.region.toLowerCase().includes(q) ||
      pkg.description.toLowerCase().includes(q) ||
      (pkg.tags ?? []).some((t) => t.toLowerCase().includes(q));

    return matchesRegion && matchesDifficulty && matchesSearch;
  });

  const totalPackages = packages.length;
  const totalActivities = activities.length;
  const avgDuration =
    packages.length > 0
      ? (packages.reduce((sum, p) => sum + p.durationDays, 0) / packages.length).toFixed(1)
      : 0;

  return (
    <div id="tour-packages-container" className="space-y-6 pb-12 text-slate-900">
      {/* Top Banner */}
      <div className="p-6 sm:p-8 rounded-[2rem] bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl sm:text-3xl font-serif text-slate-900 italic font-bold">
              Tour Packages & Itinerary Architect
            </h2>
            <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-mono font-semibold">
              Eritrea Expedition Packages
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Architect custom Eritrean itineraries, configure multi-day expeditions, set meal plans, link partner hotel reservations, and catalog UNESCO activities.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsCatalogOpen(true)}
            className="px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 hover:text-slate-900 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Sparkles className="w-4 h-4 text-amber-600" /> Activities Catalog ({activities.length})
          </button>

          <button
            onClick={() => setIsAddPackageOpen(true)}
            className="px-5 py-2.5 rounded-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold tracking-wide shadow-sm hover:shadow transition flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Tour Package
          </button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-semibold block">
            Tour Packages
          </span>
          <div className="text-2xl font-serif font-bold text-slate-900 mt-1">{totalPackages} Active</div>
          <span className="text-xs text-blue-700 font-medium">All Eritrean regions covered</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-semibold block">
            Avg Duration
          </span>
          <div className="text-2xl font-serif font-bold text-slate-900 mt-1">{avgDuration} Days</div>
          <span className="text-xs text-emerald-700 font-medium">Balanced paced expeditions</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-semibold block">
            UNESCO & Field Activities
          </span>
          <div className="text-2xl font-serif font-bold text-slate-900 mt-1">{totalActivities} Ready</div>
          <span className="text-xs text-purple-700 font-medium">Pre-cleared permit locations</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-semibold block">
            VoA Sponsorship
          </span>
          <div className="text-2xl font-serif font-bold text-slate-900 mt-1">100% Eligible</div>
          <span className="text-xs text-amber-700 font-medium">Official EritreaVisit guarantee</span>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="p-4 sm:p-5 rounded-[2rem] bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Region Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSelectedRegion('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              selectedRegion === 'all'
                ? 'bg-blue-100 border border-blue-300 text-blue-900 shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 border border-transparent'
            }`}
          >
            All Regions ({packages.length})
          </button>
          {regions.map((region) => (
            <button
              key={region}
              onClick={() => setSelectedRegion(region)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                selectedRegion === region
                  ? 'bg-blue-100 border border-blue-300 text-blue-900 shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 border border-transparent'
              }`}
            >
              {region}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search itinerary, UNESCO site..."
            className="w-full pl-10 pr-4 py-2 rounded-full bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-blue-500 shadow-xs"
          />
        </div>
      </div>

      {/* Tour Packages Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredPackages.map((pkg) => {
          const isExpanded = expandedItineraryPkgId === pkg.id;

          return (
            <div
              key={pkg.id}
              className="rounded-[2rem] bg-white border border-slate-200 shadow-xs hover:border-slate-300 transition overflow-hidden flex flex-col justify-between"
            >
              <div className="p-6 sm:p-7 space-y-4">
                {/* Header Image & Badge */}
                <div className="relative h-48 rounded-2xl overflow-hidden bg-slate-100">
                  {pkg.coverImage ? (
                    <img
                      src={pkg.coverImage}
                      alt={pkg.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <Mountain className="w-10 h-10" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                  <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider border border-white/20">
                      {pkg.region}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border ${
                        pkg.difficulty === 'Easy'
                          ? 'bg-emerald-500/80 text-white border-emerald-400/30'
                          : pkg.difficulty === 'Moderate'
                          ? 'bg-amber-500/80 text-white border-amber-400/30'
                          : 'bg-rose-500/80 text-white border-rose-400/30'
                      }`}
                    >
                      {pkg.difficulty}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                    <div>
                      <h3 className="text-xl font-serif italic text-white font-bold drop-shadow-md">
                        {pkg.title}
                      </h3>
                      <p className="text-xs text-slate-200 flex items-center gap-1 drop-shadow-sm">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        {pkg.destination}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-slate-300 uppercase tracking-widest block font-mono">From</span>
                      <div className="flex flex-col items-end">
                        <span className="text-2xl font-serif font-bold text-amber-400 drop-shadow-md">
                          ${pkg.basePrice?.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-slate-300 font-mono">
                          USD / person
                        </span>
                        {pkg.publishedPriceEur && (
                          <span
                            className="mt-0.5 text-[10px] font-mono text-lagoon-200 flex items-center gap-1"
                            title={`Advertised on ${BRAND.website}`}
                          >
                            {pkg.publishedWasPriceEur && (
                              <span className="line-through text-slate-400">
                                €{pkg.publishedWasPriceEur.toLocaleString()}
                              </span>
                            )}
                            <span>web €{pkg.publishedPriceEur.toLocaleString()}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {pkg.description}
                </p>

                {/* Tags & Key Badges */}
                <div className="flex flex-wrap gap-1.5">
                  {pkg.publishedOnWebsite && (
                    <span
                      className="px-2.5 py-0.5 rounded-md bg-lagoon-50 text-lagoon-800 text-[10px] font-semibold border border-lagoon-200 flex items-center gap-1"
                      title={`Served to ${BRAND.website} through the public catalogue feed`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-lagoon-500" /> Live on website
                    </span>
                  )}
                  {(pkg.tags ?? []).map((t, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-mono font-medium border border-slate-200"
                    >
                      #{t}
                    </span>
                  ))}
                  {pkg.visaRequired && (
                    <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-semibold border border-blue-200">
                      VoA Eligible
                    </span>
                  )}
                </div>

                {/* Day-by-Day Itinerary Accordion */}
                <div className="pt-2">
                  <button
                    onClick={() => setExpandedItineraryPkgId(isExpanded ? null : pkg.id)}
                    className="w-full p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-800 transition cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-blue-600" />
                      Day-by-Day Itinerary ({pkg.itinerary?.length || 0} Days configured)
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      {isExpanded ? 'Hide Days ▲' : 'View Schedule ▼'}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="mt-3 space-y-2 p-3 bg-slate-50/50 rounded-xl border border-slate-200 text-xs">
                      {pkg.itinerary && (pkg.itinerary ?? []).length > 0 ? (
                        (pkg.itinerary ?? []).map((day) => (
                          <div
                            key={day.id}
                            className="p-3 bg-white rounded-lg border border-slate-200 shadow-2xs space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-blue-900 font-mono text-[11px]">
                                Day {day.dayNumber}: {day.title}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {day.timeSlot}
                              </span>
                            </div>
                            <p className="text-slate-600 text-[11px] leading-relaxed">
                              {day.description}
                            </p>
                            <div className="flex items-center gap-3 text-[10px] text-slate-500 font-mono pt-1">
                              <span>📍 {day.location}</span>
                              {day.mealPlan && <span>🍽️ {day.mealPlan}</span>}
                              {day.altitudeMeters && <span>⛰️ {day.altitudeMeters}m</span>}
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-slate-400 py-3">
                          No days configured yet. Click "Architect Itinerary" below to add days.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                {canEdit ? (
                  <button
                    onClick={() => setEditingPackage(pkg)}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition cursor-pointer shadow-2xs flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Package
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400 font-medium">
                    Saved package — editing is reserved for the administrator
                  </span>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {canEdit && (
                    <button
                      onClick={() => setActiveItineraryPackage(pkg)}
                      className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Layers className="w-3.5 h-3.5 text-blue-600" /> Architect Itinerary
                    </button>
                  )}

                  {onReserveHotelForPackage && (
                    <button
                      onClick={() => onReserveHotelForPackage(pkg)}
                      className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Building className="w-3.5 h-3.5 text-amber-600" /> Book Hotel Room
                    </button>
                  )}

                  {onScheduleDeparture && (
                    <button
                      onClick={() => onScheduleDeparture(pkg)}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Calendar className="w-3.5 h-3.5 text-emerald-400" /> Schedule Departure
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tour Bookings Panel */}
      <div className="p-6 sm:p-8 rounded-[2rem] bg-white border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-serif italic text-slate-900 font-bold">
              Tour Bookings ({tourBookings.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Client, staffing, fleet and cost breakdown for a committed trip
            </p>
          </div>
          {onAddTourBooking && (
            <button
              onClick={() => setIsNewTourBookingOpen(true)}
              className="px-5 py-2.5 rounded-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold tracking-wide shadow-sm hover:shadow transition flex items-center gap-2 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" /> New Tour Booking
            </button>
          )}
        </div>

        {tourBookings.length === 0 ? (
          <p className="text-xs text-slate-500 italic p-4 bg-slate-50 rounded-2xl border border-slate-200">
            No tour bookings recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {tourBookings.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-serif font-bold text-slate-900 text-sm">{b.touristName}</span>
                    <span className="text-[9px] uppercase px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {b.status}
                    </span>
                    <span className="text-[9px] uppercase px-2 py-0.5 rounded-full font-bold bg-blue-100 text-blue-800 border border-blue-200">
                      {b.tourType}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {b.region} · {b.startDate} → {b.endDate} · {b.travelersCount} pax
                    {b.hotelName ? ` · ${b.hotelName}` : ''}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-1 flex flex-wrap gap-x-3">
                    {b.guideName && (
                      <span className="flex items-center gap-1">
                        <Compass className="w-3 h-3" /> Guide: {b.guideName}
                      </span>
                    )}
                    {b.driverName && (
                      <span className="flex items-center gap-1">
                        <Truck className="w-3 h-3" /> Driver: {b.driverName}
                      </span>
                    )}
                    {b.vehicleName && <span>{b.vehicleName}</span>}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-lg font-serif font-bold text-slate-900">
                    ${b.totalPackageUSD.toLocaleString()}
                  </span>
                  <p className="text-[10px] text-slate-500 font-mono">
                    {b.travelersCount} × ${b.pricePerPersonUSD.toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Tour Booking Modal */}
      {isNewTourBookingOpen && onAddTourBooking && (
        <NewTourBookingModal
          tourists={tourists}
          hotels={hotels}
          employees={employees}
          vehicles={vehicles}
          onClose={() => setIsNewTourBookingOpen(false)}
          onSave={onAddTourBooking}
        />
      )}

      {/* Add Package Modal */}
      {isAddPackageOpen && (
        <AddEditPackageModal
          onClose={() => setIsAddPackageOpen(false)}
          onSave={(newPkg) => {
            onAddPackage(newPkg);
            setIsAddPackageOpen(false);
          }}
        />
      )}

      {/* Edit Package Modal */}
      {editingPackage && (
        <AddEditPackageModal
          pkg={editingPackage}
          onClose={() => setEditingPackage(null)}
          onSave={(updatedPkg) => {
            onUpdatePackage(updatedPkg);
            setEditingPackage(null);
          }}
        />
      )}

      {/* Day Itinerary Builder Modal */}
      {activeItineraryPackage && (
        <DayItineraryBuilderModal
          pkg={activeItineraryPackage}
          activities={activities}
          onClose={() => setActiveItineraryPackage(null)}
          onSaveItinerary={(packageId, itinerary) => {
            onSaveItinerary(packageId, itinerary);
            setActiveItineraryPackage(null);
          }}
          onAddActivity={onAddActivity}
        />
      )}

      {/* Activity Catalog Modal */}
      {isCatalogOpen && (
        <ActivityCatalogModal
          activities={activities}
          onClose={() => setIsCatalogOpen(false)}
          onAddActivity={onAddActivity}
        />
      )}
    </div>
  );
};
