/**
 * JobMap Page (AxonMap™) — Interactive Startup & Job Ecosystem Map
 * Styled in the Deep Black (#0B0B0F) & Violet Blue (#6870FF) palette.
 * Uses official OpenStreetMap tiles (tile.openstreetmap.org) with dark-mode CSS styling (zero API key required, no watermarks).
 */

import { safeUrl } from '../utils/safeUrl.js';
import { useState, useEffect, useRef, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Map as MapIcon,
  MapPin,
  Search,
  ExternalLink,
  Building2,
  Navigation,
  RefreshCw,
  Eye
} from 'lucide-react';
import toast from 'react-hot-toast';
import jobService from '../services/jobService';
import JobDetailModal from '../components/JobDetailModal';
import SEO from '../components/SEO';

// ─── Bangalore Neighborhood Anchors for Natural Geographic Spread ──────────
const BANGALORE_ANCHORS = [
  { name: 'Koramangala, Bengaluru', lat: 12.9352, lng: 77.6245 },
  { name: 'HSR Layout, Bengaluru', lat: 12.9121, lng: 77.6446 },
  { name: 'Indiranagar, Bengaluru', lat: 12.9784, lng: 77.6408 },
  { name: 'Bellandur / ORR, Bengaluru', lat: 12.9304, lng: 77.6784 },
  { name: 'Whitefield, Bengaluru', lat: 12.9698, lng: 77.7500 },
  { name: 'MG Road / CBD, Bengaluru', lat: 12.9756, lng: 77.6066 },
  { name: 'Electronic City, Bengaluru', lat: 12.8452, lng: 77.6602 },
  { name: 'Manyata / Hebbal, Bengaluru', lat: 13.0451, lng: 77.6200 },
  { name: 'JP Nagar / Jayanagar, Bengaluru', lat: 12.9165, lng: 77.5855 },
  { name: 'Domlur, Bengaluru', lat: 12.9609, lng: 77.6387 },
  { name: 'Marathahalli, Bengaluru', lat: 12.9591, lng: 77.6974 },
  { name: 'Sarjapur Road, Bengaluru', lat: 12.9010, lng: 77.6874 },
  { name: 'Malleshwaram, Bengaluru', lat: 13.0031, lng: 77.5643 },
  { name: 'Yelahanka, Bengaluru', lat: 13.1007, lng: 77.5963 },
  { name: 'BTM Layout, Bengaluru', lat: 12.9166, lng: 77.6101 },
  { name: 'Rajajinagar, Bengaluru', lat: 12.9982, lng: 77.5530 },
  { name: 'CV Raman Nagar, Bengaluru', lat: 12.9855, lng: 77.6639 },
  { name: 'Banashankari, Bengaluru', lat: 12.9255, lng: 77.5468 }
];

// ─── Pan-India & Global Tech Coordinates ──────────────────────────────────
const CITY_COORDS = [
  { match: /koramangala/i, lat: 12.9352, lng: 77.6245, hubName: 'Koramangala, Bengaluru', region: 'bangalore' },
  { match: /hsr/i, lat: 12.9121, lng: 77.6446, hubName: 'HSR Layout, Bengaluru', region: 'bangalore' },
  { match: /indiranagar/i, lat: 12.9784, lng: 77.6408, hubName: 'Indiranagar, Bengaluru', region: 'bangalore' },
  { match: /whitefield/i, lat: 12.9698, lng: 77.7500, hubName: 'Whitefield, Bengaluru', region: 'bangalore' },
  { match: /bellandur|marathahalli|orr/i, lat: 12.9304, lng: 77.6784, hubName: 'Bellandur / ORR, Bengaluru', region: 'bangalore' },
  { match: /electronic city/i, lat: 12.8452, lng: 77.6602, hubName: 'Electronic City, Bengaluru', region: 'bangalore' },
  { match: /bangalore|bengaluru|karnataka/i, lat: 12.9716, lng: 77.5946, hubName: 'Bengaluru', region: 'bangalore' },
  { match: /hyderabad|telangana/i, lat: 17.4435, lng: 78.3772, hubName: 'HITEC City, Hyderabad', region: 'india' },
  { match: /mumbai|maharashtra/i, lat: 19.0658, lng: 72.8691, hubName: 'BKC / Powai, Mumbai', region: 'india' },
  { match: /pune/i, lat: 18.5913, lng: 73.7389, hubName: 'Hinjewadi, Pune', region: 'india' },
  { match: /gurgaon|gurugram|noida|delhi|ncr/i, lat: 28.4950, lng: 77.0895, hubName: 'Cyber City, Delhi NCR', region: 'india' },
  { match: /chennai|tamil nadu/i, lat: 12.9165, lng: 80.2271, hubName: 'OMR Tech Corridor, Chennai', region: 'india' },
  { match: /chicago/i, lat: 41.8781, lng: -87.6298, hubName: 'Chicago, IL', region: 'global' },
  { match: /texas|austin|dallas/i, lat: 30.2672, lng: -97.7431, hubName: 'Austin, Texas', region: 'global' },
  { match: /san francisco|california|bay area|silicon valley|ca\b/i, lat: 37.7749, lng: -122.4194, hubName: 'San Francisco, CA', region: 'global' },
  { match: /new york|ny\b|nyc/i, lat: 40.7128, lng: -74.0060, hubName: 'New York, NY', region: 'global' },
  { match: /seattle|washington/i, lat: 47.6062, lng: -122.3321, hubName: 'Seattle, WA', region: 'global' },
  { match: /london|uk|united kingdom/i, lat: 51.5072, lng: -0.1276, hubName: 'London, UK', region: 'global' },
  { match: /berlin|munich|germany/i, lat: 52.5200, lng: 13.4050, hubName: 'Berlin, Germany', region: 'global' },
  { match: /netherlands|amsterdam|utrecht/i, lat: 52.3676, lng: 4.9041, hubName: 'Amsterdam, Netherlands', region: 'global' },
  { match: /singapore/i, lat: 1.3521, lng: 103.8198, hubName: 'Singapore', region: 'global' },
  { match: /canada|toronto|vancouver/i, lat: 43.6532, lng: -79.3832, hubName: 'Toronto, Canada', region: 'global' },
  { match: /usa|united states|us\b/i, lat: 37.7749, lng: -122.4194, hubName: 'USA Tech Hub', region: 'global' }
];

// ─── Curated Bangalore Startup Ecosystem Anchors ───────────────────────────
const CURATED_BLR_STARTUPS = [
  {
    id: 'blr-sarvam',
    title: 'Applied AI Engineer — Foundation Models',
    company: 'Sarvam AI',
    location: 'Koramangala, Bengaluru',
    sector: 'AI & ML',
    lat: 12.9365,
    lng: 77.6262,
    type: 'FULL_TIME',
    salary: '₹28–45 LPA',
    url: 'https://www.sarvam.ai',
    source: 'BLR Startup Map',
    isCurated: true
  },
  {
    id: 'blr-razorpay',
    title: 'Senior Full-Stack Engineer (Payments & AI)',
    company: 'Razorpay',
    location: 'Koramangala, Bengaluru',
    sector: 'FinTech',
    lat: 12.9341,
    lng: 77.6132,
    type: 'FULL_TIME',
    salary: '₹25–42 LPA',
    url: 'https://razorpay.com/jobs/',
    source: 'BLR Startup Map',
    isCurated: true
  },
  {
    id: 'blr-krutrim',
    title: 'ML Systems & LLM Inference Engineer',
    company: 'Krutrim AI',
    location: 'HSR Layout, Bengaluru',
    sector: 'AI & ML',
    lat: 12.9142,
    lng: 77.6388,
    type: 'FULL_TIME',
    salary: '₹24–40 LPA',
    url: 'https://www.olakrutrim.com/careers',
    source: 'BLR Startup Map',
    isCurated: true
  },
  {
    id: 'blr-cred',
    title: 'Backend & Distributed Systems Engineer',
    company: 'CRED',
    location: 'Indiranagar, Bengaluru',
    sector: 'FinTech',
    lat: 12.9762,
    lng: 77.6415,
    type: 'FULL_TIME',
    salary: '₹30–50 LPA',
    url: 'https://careers.cred.club/',
    source: 'BLR Startup Map',
    isCurated: true
  },
  {
    id: 'blr-ather',
    title: 'Embedded & Cloud IoT Software Engineer',
    company: 'Ather Energy',
    location: 'Indiranagar, Bengaluru',
    sector: 'DeepTech',
    lat: 12.9845,
    lng: 77.6345,
    type: 'FULL_TIME',
    salary: '₹18–32 LPA',
    url: 'https://www.atherenergy.com/careers',
    source: 'BLR Startup Map',
    isCurated: true
  },
  {
    id: 'blr-meesho',
    title: 'Software Development Engineer II — AI Personalization',
    company: 'Meesho',
    location: 'Bellandur / ORR, Bengaluru',
    sector: 'Consumer & E-Com',
    lat: 12.9318,
    lng: 77.6745,
    type: 'FULL_TIME',
    salary: '₹26–44 LPA',
    url: 'https://www.meesho.io/jobs',
    source: 'BLR Startup Map',
    isCurated: true
  },
  {
    id: 'blr-groww',
    title: 'Product Engineer — Web & Trading Platform',
    company: 'Groww',
    location: 'Bellandur / ORR, Bengaluru',
    sector: 'FinTech',
    lat: 12.9215,
    lng: 77.6841,
    type: 'FULL_TIME',
    salary: '₹22–38 LPA',
    url: 'https://groww.in/careers',
    source: 'BLR Startup Map',
    isCurated: true
  },
  {
    id: 'blr-zerodha',
    title: 'Full-Stack Developer (Go / Vue / Python)',
    company: 'Zerodha',
    location: 'JP Nagar, Bengaluru',
    sector: 'FinTech',
    lat: 12.9082,
    lng: 77.5852,
    type: 'FULL_TIME',
    salary: '₹20–36 LPA',
    url: 'https://zerodha.com/careers/',
    source: 'BLR Startup Map',
    isCurated: true
  },
  {
    id: 'blr-postman',
    title: 'Software Engineer — API Platform & AI Agents',
    company: 'Postman',
    location: 'Domlur / MG Road, Bengaluru',
    sector: 'SaaS & Cloud',
    lat: 12.9635,
    lng: 77.6382,
    type: 'FULL_TIME',
    salary: '₹25–45 LPA',
    url: 'https://www.postman.com/company/careers/',
    source: 'BLR Startup Map',
    isCurated: true
  },
  {
    id: 'blr-whitefield-ai',
    title: 'Cloud & Kubernetes Platform Engineer',
    company: 'Hasura',
    location: 'Whitefield, Bengaluru',
    sector: 'SaaS & Cloud',
    lat: 12.9712,
    lng: 77.7485,
    type: 'FULL_TIME',
    salary: '₹24–40 LPA',
    url: 'https://hasura.io/careers/',
    source: 'BLR Startup Map',
    isCurated: true
  },
  {
    id: 'blr-ecity-infosys',
    title: 'Specialist Programmer — GenAI & Cloud',
    company: 'Infosys AI Labs',
    location: 'Electronic City, Bengaluru',
    sector: 'SaaS & Cloud',
    lat: 12.8468,
    lng: 77.6632,
    type: 'FULL_TIME',
    salary: '₹12–22 LPA',
    url: 'https://www.infosys.com/careers/',
    source: 'BLR Startup Map',
    isCurated: true
  },
  {
    id: 'blr-manyata',
    title: 'Full-Stack React & Node.js Engineer',
    company: 'Target Tech India',
    location: 'Manyata Tech Park, Bengaluru',
    sector: 'Consumer & E-Com',
    lat: 13.0462,
    lng: 77.6215,
    type: 'FULL_TIME',
    salary: '₹18–30 LPA',
    url: 'https://india.target.com/careers',
    source: 'BLR Startup Map',
    isCurated: true
  }
];

/**
 * Wider deterministic golden-angle spiral offset so pins spread naturally across the city
 */
function getJitterOffset(index, seedStr = '') {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 1000;
  }
  const angle = ((index * 137.508 + hash) % 360) * (Math.PI / 180);
  const ring = Math.floor(index / 6) + 1;
  const radius = 0.008 * Math.sqrt(ring) + ((hash % 10) * 0.0008);
  return {
    dLat: Math.cos(angle) * radius,
    dLng: Math.sin(angle) * radius
  };
}

function detectSector(job) {
  const text = `${job.title || ''} ${job.company || ''} ${job.category || ''} ${job.description || ''}`.toLowerCase();
  if (/ai|ml|machine learning|llm|data|nlp|deep learning|python/i.test(text)) return 'AI & ML';
  if (/fintech|payment|bank|finance|crypto|trading/i.test(text)) return 'FinTech';
  if (/ecommerce|retail|consumer|sales|marketing|growth/i.test(text)) return 'Consumer & E-Com';
  if (/hardware|iot|embedded|ev|robotics/i.test(text)) return 'DeepTech';
  return 'SaaS & Cloud';
}

function resolveJobCoordinates(job, index) {
  const locText = `${job.location || ''} ${job.title || ''} ${job.company || ''}`;

  for (const entry of CITY_COORDS) {
    if (entry.match.test(locText)) {
      if (entry.region === 'bangalore' && entry.hubName === 'Bengaluru') {
        const anchor = BANGALORE_ANCHORS[index % BANGALORE_ANCHORS.length];
        const { dLat, dLng } = getJitterOffset(index, job.id || job.title);
        return {
          lat: anchor.lat + dLat,
          lng: anchor.lng + dLng,
          hubName: anchor.name,
          region: 'bangalore'
        };
      }

      const { dLat, dLng } = getJitterOffset(index, job.id || job.title);
      return {
        lat: entry.lat + dLat,
        lng: entry.lng + dLng,
        hubName: entry.hubName,
        region: entry.region
      };
    }
  }

  // Spread remote / general roles across the 18 Bangalore neighborhoods so the map looks organic
  const fallbackAnchor = BANGALORE_ANCHORS[index % BANGALORE_ANCHORS.length];
  const { dLat, dLng } = getJitterOffset(index, job.id || job.company);
  return {
    lat: fallbackAnchor.lat + dLat,
    lng: fallbackAnchor.lng + dLng,
    hubName: `${fallbackAnchor.name}${job.location ? ` • ${job.location}` : ''}`,
    region: 'bangalore'
  };
}

function JobMap() {
  const [dbJobs, setDbJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mapRegion, setMapRegion] = useState('bangalore'); // 'bangalore' | 'india' | 'global'
  const [searchQuery, setSearchQuery] = useState('');
  const [activePinId, setActivePinId] = useState(null);
  const [detailJobId, setDetailJobId] = useState(null);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const markerMapRef = useRef({});

  // Fetch live jobs from backend
  const fetchAllMapJobs = async () => {
    setLoading(true);
    try {
      const data = await jobService.getJobs(1, 100, {});
      setDbJobs(data.jobs || []);
    } catch (error) {
      console.error('Failed to load jobs for map:', error);
      toast.error('Could not fetch live database jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllMapJobs();
  }, []);

  // Combine Curated Bangalore Startups + Live Database Jobs
  const mappedItems = useMemo(() => {
    const liveMapped = dbJobs.map((job, idx) => {
      const coords = resolveJobCoordinates(job, idx);
      return {
        ...job,
        lat: coords.lat,
        lng: coords.lng,
        hubName: coords.hubName,
        region: coords.region,
        sector: detectSector(job),
        isCurated: false
      };
    });

    const curatedMapped = CURATED_BLR_STARTUPS.map((item) => ({
      ...item,
      hubName: item.location,
      region: 'bangalore'
    }));

    return [...curatedMapped, ...liveMapped];
  }, [dbJobs]);

  // Filter items based on search query
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return mappedItems;
    const q = searchQuery.toLowerCase();
    return mappedItems.filter((item) => {
      const matchText = `${item.title} ${item.company} ${item.location} ${item.hubName} ${item.sector}`.toLowerCase();
      return matchText.includes(q);
    });
  }, [mappedItems, searchQuery]);

  // Initialize Leaflet Map with Official OpenStreetMap Tiles (No API Key Required!)
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [12.9516, 77.6346], // Central Bengaluru
      zoom: 12,
      zoomControl: false
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Official OpenStreetMap Tile Server (100% free, no API key watermark ever)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = markersLayer;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Render custom glowing pins whenever filteredItems or activePinId changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();
    markerMapRef.current = {};

    filteredItems.forEach((item) => {
      const isSelected = activePinId === item.id;
      const initial = (item.company || 'G').charAt(0).toUpperCase();
      const shortCompany = (item.company || 'Company').slice(0, 14);

      const pinHtml = `
        <div style="
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px 4px 5px;
          border-radius: 999px;
          background: ${isSelected ? 'linear-gradient(135deg, #6870FF, #5258E8)' : 'rgba(11, 11, 15, 0.94)'};
          border: 1.5px solid ${isSelected ? '#F4F6FF' : '#6870FF'};
          box-shadow: ${isSelected ? '0 0 22px rgba(104, 112, 255, 0.9)' : '0 4px 14px rgba(0, 0, 0, 0.7), 0 0 10px rgba(104, 112, 255, 0.35)'};
          color: #F4F6FF;
          font-family: Inter, system-ui, sans-serif;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
          transform: ${isSelected ? 'scale(1.12)' : 'scale(1)'};
          transition: all 0.2s ease;
          cursor: pointer;
        ">
          <span style="
            width: 20px;
            height: 20px;
            border-radius: 50%;
            background: ${isSelected ? '#0B0B0F' : '#6870FF'};
            color: #F4F6FF;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            font-weight: 800;
          ">${initial}</span>
          <span>${shortCompany}</span>
        </div>
      `;

      const icon = L.divIcon({
        className: 'custom-axon-map-pin',
        html: pinHtml,
        iconSize: [120, 30],
        iconAnchor: [60, 15]
      });

      const marker = L.marker([item.lat, item.lng], { icon });

      const popupHtml = `
        <div style="
          min-width: 230px;
          max-width: 270px;
          font-family: Inter, system-ui, sans-serif;
          color: #F4F6FF;
        ">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
            <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:6px;background:rgba(104,112,255,0.2);color:#A5ADFF;border:1px solid rgba(104,112,255,0.35);">
              ${item.sector}
            </span>
            <span style="font-size:10px;color:#8A8F98;">${item.source || 'Live Job'}</span>
          </div>
          <div style="font-size:14px;font-weight:800;color:#F4F6FF;line-height:1.3;margin-bottom:2px;">
            ${item.title}
          </div>
          <div style="font-size:12px;font-weight:600;color:#868DFF;margin-bottom:4px;">
            ${item.company}
          </div>
          <div style="font-size:11px;color:#8A8F98;margin-bottom:8px;">
            📍 ${item.hubName}
          </div>
          <div style="display:flex;gap:6px;">
            <a href="${item.url || '#'}" target="_blank" rel="noopener noreferrer" style="
              flex:1;
              text-align:center;
              padding:6px 10px;
              border-radius:8px;
              background:#6870FF;
              color:#F4F6FF;
              font-size:11px;
              font-weight:700;
              text-decoration:none;
            ">Apply ↗</a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, {
        className: 'axon-dark-popup',
        closeButton: true
      });

      marker.on('click', () => {
        setActivePinId(item.id);
      });

      marker.addTo(markersLayer);
      markerMapRef.current[item.id] = marker;
    });
  }, [filteredItems, activePinId]);

  const handleSelectRegion = (region) => {
    setMapRegion(region);
    const map = mapInstanceRef.current;
    if (!map) return;

    if (region === 'bangalore') {
      map.flyTo([12.9516, 77.6346], 12, { duration: 1.2 });
    } else if (region === 'india') {
      map.flyTo([20.5937, 78.9629], 5, { duration: 1.2 });
    } else {
      map.flyTo([25.0, 15.0], 2, { duration: 1.2 });
    }
  };

  const handleFocusItem = (item) => {
    setActivePinId(item.id);
    const map = mapInstanceRef.current;
    if (map) {
      map.flyTo([item.lat, item.lng], Math.max(map.getZoom(), 14), { duration: 0.9 });
      const marker = markerMapRef.current[item.id];
      if (marker) {
        setTimeout(() => marker.openPopup(), 350);
      }
    }
  };

  return (
    <div className="flex flex-col h-full min-h-[calc(100vh-130px)]">
      <SEO
        title="AxonMap™ - Interactive Startup & Job Ecosystem Map | GoAxonAI"
        description="Explore startups and live tech job openings across Bengaluru and global hubs on an interactive map."
        keywords="Bangalore startup map, tech jobs map Bengaluru, interactive job map, GoAxonAI"
        url="https://www.goaxonai.in/job-map"
      />

      {/* Dark-mode CSS styling for OpenStreetMap tiles + custom popups */}
      <style>{`
        .axon-map-wrapper .leaflet-tile-pane {
          filter: invert(100%) hue-rotate(190deg) brightness(92%) contrast(92%) saturate(85%);
        }
        .axon-map-wrapper .leaflet-container {
          background: #0B0B0F !important;
        }
        .axon-dark-popup .leaflet-popup-content-wrapper {
          background: #16171F !important;
          color: #F4F6FF !important;
          border: 1px solid rgba(104, 112, 255, 0.45) !important;
          border-radius: 16px !important;
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.75) !important;
        }
        .axon-dark-popup .leaflet-popup-tip {
          background: #16171F !important;
        }
        .axon-dark-popup .leaflet-popup-close-button {
          color: #8A8F98 !important;
        }
        .custom-axon-map-pin {
          background: transparent !important;
          border: none !important;
        }
      `}</style>

      {/* Top Controls Bar (Clean — Hubs & Sector rows removed) */}
      <div className="mb-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-500/20 border border-primary-500/40 flex items-center justify-center">
              <MapIcon className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-[#F4F6FF] tracking-tight flex items-center gap-2">
                Bangalore & Tech Startup Job Map
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary-500/20 border border-primary-500/40 text-primary-300">
                  {filteredItems.length} Mapped Roles
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-dark-400">
                Interactive startup & live job directory mapped across Bengaluru neighborhoods and global tech hubs
              </p>
            </div>
          </div>

          {/* Region Switcher + Search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-dark-800/90 p-1 rounded-xl border border-dark-700">
              <button
                type="button"
                onClick={() => handleSelectRegion('bangalore')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  mapRegion === 'bangalore'
                    ? 'bg-[#6870FF] text-[#F4F6FF] shadow-md shadow-primary-500/25'
                    : 'text-dark-400 hover:text-[#F4F6FF]'
                }`}
              >
                📍 Bengaluru Map
              </button>
              <button
                type="button"
                onClick={() => handleSelectRegion('india')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  mapRegion === 'india'
                    ? 'bg-[#6870FF] text-[#F4F6FF] shadow-md shadow-primary-500/25'
                    : 'text-dark-400 hover:text-[#F4F6FF]'
                }`}
              >
                🇮🇳 Pan-India
              </button>
              <button
                type="button"
                onClick={() => handleSelectRegion('global')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  mapRegion === 'global'
                    ? 'bg-[#6870FF] text-[#F4F6FF] shadow-md shadow-primary-500/25'
                    : 'text-dark-400 hover:text-[#F4F6FF]'
                }`}
              >
                🌍 Global View
              </button>
            </div>

            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-dark-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search company, role, location..."
                className="input py-2 pl-9 pr-3 text-xs sm:text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Split View: Left Interactive Map Canvas + Right Directory Drawer */}
      <div className="grid lg:grid-cols-12 gap-4 flex-1 min-h-[560px]">
        {/* Interactive Map Canvas */}
        <div className="axon-map-wrapper lg:col-span-7 xl:col-span-8 relative rounded-2xl overflow-hidden border border-dark-700/80 shadow-2xl bg-[#0B0B0F] min-h-[450px] lg:min-h-full">
          <div ref={mapContainerRef} className="w-full h-full min-h-[450px] lg:min-h-[600px] z-10" />

          {/* Reset Map View Button */}
          <button
            type="button"
            onClick={() => handleSelectRegion('bangalore')}
            className="absolute top-3 right-3 z-[400] bg-[#0B0B0F]/90 hover:bg-dark-800 backdrop-blur-md border border-dark-700 text-xs font-semibold text-[#F4F6FF] px-3 py-2 rounded-xl flex items-center gap-1.5 shadow-lg transition-colors"
          >
            <Navigation className="w-3.5 h-3.5 text-primary-400" />
            Reset View
          </button>
        </div>

        {/* Right Side Startup & Job Directory List */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col rounded-2xl border border-dark-700/80 bg-dark-800/50 backdrop-blur-xl overflow-hidden max-h-[620px] lg:max-h-[calc(100vh-210px)]">
          <div className="p-3.5 border-b border-dark-700/80 flex items-center justify-between bg-dark-900/60">
            <span className="text-xs font-bold uppercase tracking-wider text-dark-300 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-primary-400" />
              Mapped Startups & Roles ({filteredItems.length})
            </span>
            <button
              type="button"
              onClick={fetchAllMapJobs}
              className="text-xs text-dark-400 hover:text-[#F4F6FF] flex items-center gap-1"
              title="Refresh jobs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-primary-400' : ''}`} />
              Sync
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-sidebar-scroll">
            {filteredItems.length === 0 ? (
              <div className="text-center py-12 px-4">
                <MapPin className="w-10 h-10 text-dark-500 mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#F4F6FF]">No startups or jobs match your search</p>
                <p className="text-xs text-dark-400 mt-1">
                  Try clearing your search filter.
                </p>
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = activePinId === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleFocusItem(item)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-primary-500/15 border-primary-500 shadow-lg shadow-primary-500/10'
                        : 'bg-dark-900/70 border-dark-700/70 hover:border-primary-500/40 hover:bg-dark-800/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6870FF] to-[#4146C8] text-[#F4F6FF] font-black text-sm flex items-center justify-center flex-shrink-0 shadow-md">
                          {(item.company || 'G').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#F4F6FF] truncate">
                            {item.title}
                          </h3>
                          <p className="text-xs font-semibold text-primary-400 truncate">
                            {item.company}
                          </p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-primary-500/15 border border-primary-500/30 text-primary-300 flex-shrink-0">
                        {item.sector}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-2.5 text-[11px] text-dark-400">
                      <span className="flex items-center gap-1 text-dark-300">
                        <MapPin className="w-3 h-3 text-primary-400" />
                        {item.hubName}
                      </span>
                      {item.salary && item.salary !== '***' && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {item.salary}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-dark-700/60">
                      {!item.isCurated && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailJobId(item.id);
                          }}
                          className="btn-secondary py-1.5 px-3 text-xs flex items-center justify-center gap-1.5 rounded-lg"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details & AI Match
                        </button>
                      )}
                      <a
                        href={safeUrl(item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="btn-primary py-1.5 px-3 text-xs flex-1 flex items-center justify-center gap-1.5 rounded-lg"
                      >
                        Apply
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Job Detail Modal for live database jobs */}
      {detailJobId && (
        <JobDetailModal
          jobId={detailJobId}
          onClose={() => setDetailJobId(null)}
        />
      )}
    </div>
  );
}

export default JobMap;
