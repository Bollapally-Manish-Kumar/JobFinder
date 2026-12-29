/**
 * JobMap Page — Geospatial Ecosystem & Role Directory
 * Uses official OpenStreetMap tiles with calibrated dark filter and hairline split-pane directory.
 */

import { safeUrl } from '../utils/safeUrl.js';
import { useState, useEffect, useRef, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Search,
  ExternalLink,
  Navigation,
  RefreshCw,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import jobService from '../services/jobService';
import JobDetailModal from '../components/JobDetailModal';
import SEO from '../components/SEO';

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
  { name: 'Banashankari, Bengaluru', lat: 12.9255, lng: 77.5468 },
];

const HYDERABAD_ANCHORS = [
  { name: 'HITEC City, Hyderabad', lat: 17.4435, lng: 78.3772 },
  { name: 'Gachibowli, Hyderabad', lat: 17.4401, lng: 78.3489 },
  { name: 'Madhapur, Hyderabad', lat: 17.4483, lng: 78.3915 },
  { name: 'Kondapur, Hyderabad', lat: 17.4604, lng: 78.3560 },
  { name: 'Financial District, Hyderabad', lat: 17.4170, lng: 78.3400 },
  { name: 'Banjara Hills, Hyderabad', lat: 17.4126, lng: 78.4482 },
  { name: 'Jubilee Hills, Hyderabad', lat: 17.4310, lng: 78.4070 },
  { name: 'Begumpet, Hyderabad', lat: 17.4448, lng: 78.4660 },
  { name: 'Secunderabad, Hyderabad', lat: 17.4399, lng: 78.4983 },
  { name: 'Uppal, Hyderabad', lat: 17.4058, lng: 78.5591 },
];

const INDIA_CENTER = { lat: 20.5937, lng: 78.9629 };

const CITY_COORDS = [
  { match: /koramangala/i, lat: 12.9352, lng: 77.6245, hubName: 'Koramangala, Bengaluru', region: 'bangalore' },
  { match: /hsr/i, lat: 12.9121, lng: 77.6446, hubName: 'HSR Layout, Bengaluru', region: 'bangalore' },
  { match: /indiranagar/i, lat: 12.9784, lng: 77.6408, hubName: 'Indiranagar, Bengaluru', region: 'bangalore' },
  { match: /whitefield/i, lat: 12.9698, lng: 77.7500, hubName: 'Whitefield, Bengaluru', region: 'bangalore' },
  { match: /bellandur|marathahalli|orr/i, lat: 12.9304, lng: 77.6784, hubName: 'Bellandur / ORR, Bengaluru', region: 'bangalore' },
  { match: /electronic city/i, lat: 12.8452, lng: 77.6602, hubName: 'Electronic City, Bengaluru', region: 'bangalore' },
  { match: /bangalore|bengaluru/i, lat: 12.9716, lng: 77.5946, hubName: 'Bengaluru', region: 'bangalore' },
  { match: /hitec city/i, lat: 17.4435, lng: 78.3772, hubName: 'HITEC City, Hyderabad', region: 'hyderabad' },
  { match: /madhapur/i, lat: 17.4483, lng: 78.3915, hubName: 'Madhapur, Hyderabad', region: 'hyderabad' },
  { match: /gachibowli/i, lat: 17.4401, lng: 78.3489, hubName: 'Gachibowli, Hyderabad', region: 'hyderabad' },
  { match: /kondapur/i, lat: 17.4604, lng: 78.3560, hubName: 'Kondapur, Hyderabad', region: 'hyderabad' },
  { match: /financial district|nanakramguda/i, lat: 17.4170, lng: 78.3400, hubName: 'Financial District, Hyderabad', region: 'hyderabad' },
  { match: /banjara hills/i, lat: 17.4126, lng: 78.4482, hubName: 'Banjara Hills, Hyderabad', region: 'hyderabad' },
  { match: /jubilee hills/i, lat: 17.4310, lng: 78.4070, hubName: 'Jubilee Hills, Hyderabad', region: 'hyderabad' },
  { match: /begumpet/i, lat: 17.4448, lng: 78.4660, hubName: 'Begumpet, Hyderabad', region: 'hyderabad' },
  { match: /secunderabad/i, lat: 17.4399, lng: 78.4983, hubName: 'Secunderabad, Hyderabad', region: 'hyderabad' },
  { match: /uppal/i, lat: 17.4058, lng: 78.5591, hubName: 'Uppal, Hyderabad', region: 'hyderabad' },
  { match: /hyderabad/i, lat: 17.3850, lng: 78.4867, hubName: 'Hyderabad', region: 'hyderabad' },
  { match: /mumbai/i, lat: 19.0658, lng: 72.8691, hubName: 'BKC / Powai, Mumbai', region: 'india' },
  { match: /pune/i, lat: 18.5913, lng: 73.7389, hubName: 'Hinjewadi, Pune', region: 'india' },
  { match: /gurgaon|gurugram/i, lat: 28.4595, lng: 77.0266, hubName: 'Gurugram', region: 'india' },
  { match: /noida/i, lat: 28.5355, lng: 77.3910, hubName: 'Noida', region: 'india' },
  { match: /delhi/i, lat: 28.6139, lng: 77.2090, hubName: 'Delhi', region: 'india' },
  { match: /chennai/i, lat: 12.9165, lng: 80.2271, hubName: 'OMR Tech Corridor, Chennai', region: 'india' },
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
  { match: /usa|united states|us\b/i, lat: 37.7749, lng: -122.4194, hubName: 'USA Tech Hub', region: 'global' },
];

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
    isCurated: true,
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
    isCurated: true,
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
    isCurated: true,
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
    isCurated: true,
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
    isCurated: true,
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
    isCurated: true,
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
    isCurated: true,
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
    isCurated: true,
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
    isCurated: true,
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
    isCurated: true,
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
    isCurated: true,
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
    isCurated: true,
  },
];

const SECTORS = ['All', 'AI & ML', 'FinTech', 'SaaS & Cloud', 'DeepTech', 'Consumer & E-Com'];

function getJitterOffset(index, seedStr = '') {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 1000;
  }
  const angle = ((index * 137.508 + hash) % 360) * (Math.PI / 180);
  const ring = Math.floor(index / 6) + 1;
  const radius = 0.008 * Math.sqrt(ring) + (hash % 10) * 0.0008;
  return {
    dLat: Math.cos(angle) * radius,
    dLng: Math.sin(angle) * radius,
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
  const locText = job.location || '';

  for (const entry of CITY_COORDS) {
    if (entry.match.test(locText)) {
      if (entry.region === 'bangalore' && entry.hubName === 'Bengaluru') {
        const anchor = BANGALORE_ANCHORS[index % BANGALORE_ANCHORS.length];
        const { dLat, dLng } = getJitterOffset(index, job.id || job.title);
        return {
          lat: anchor.lat + dLat,
          lng: anchor.lng + dLng,
          hubName: anchor.name,
          region: 'bangalore',
        };
      }

      if (entry.region === 'hyderabad' && entry.hubName === 'Hyderabad') {
        const anchor = HYDERABAD_ANCHORS[index % HYDERABAD_ANCHORS.length];
        const { dLat, dLng } = getJitterOffset(index, job.id || job.title);
        return {
          lat: anchor.lat + dLat,
          lng: anchor.lng + dLng,
          hubName: anchor.name,
          region: 'hyderabad',
        };
      }

      const { dLat, dLng } = getJitterOffset(index, job.id || job.title);
      return {
        lat: entry.lat + dLat,
        lng: entry.lng + dLng,
        hubName: entry.hubName,
        region: entry.region,
      };
    }
  }

  const location = (job.location || '').trim();
  if (/remote|worldwide|global|anywhere/i.test(location)) {
    const isIndiaRemote = /india/i.test(location);
    return {
      lat: isIndiaRemote ? INDIA_CENTER.lat : null,
      lng: isIndiaRemote ? INDIA_CENTER.lng : null,
      hubName: location || 'Remote',
      region: isIndiaRemote ? 'india' : 'global',
    };
  }

  if (!location || /not specified|unspecified/i.test(location)) {
    return {
      lat: null,
      lng: null,
      hubName: location || 'Location not specified',
      region: 'india',
    };
  }

  return {
    lat: null,
    lng: null,
    hubName: location,
    region: 'india',
    geocodeQuery: location,
  };
}

function getGeocodeKey(location) {
  return location.trim().replace(/\s+/g, ' ').replace(/,?\s*india$/i, '').toLowerCase();
}

function JobMap() {
  const [dbJobs, setDbJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mapRegion, setMapRegion] = useState('india');
  const [geocodedLocations, setGeocodedLocations] = useState({});
  const [resolvingLocations, setResolvingLocations] = useState(false);
  const [selectedSector, setSelectedSector] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activePinId, setActivePinId] = useState(null);
  const [detailJobId, setDetailJobId] = useState(null);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const markerMapRef = useRef({});
  const requestedGeocodesRef = useRef(new Set());

  const fetchAllMapJobs = async () => {
    setLoading(true);
    try {
      const [latestData, indiaData] = await Promise.all([
        jobService.getJobs(1, 100, {}),
        jobService.getJobs(1, 100, { isIndiaEligible: 'true' }),
      ]);
      const jobsById = new Map();
      [...(latestData.jobs || []), ...(indiaData.jobs || [])].forEach((job) => {
        jobsById.set(job.id, job);
      });
      setDbJobs([...jobsById.values()]);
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

  useEffect(() => {
    const locations = new Map();
    dbJobs.forEach((job, index) => {
      const coordinates = resolveJobCoordinates(job, index);
      if (coordinates.geocodeQuery) {
        const key = getGeocodeKey(coordinates.geocodeQuery);
        if (
          !Object.prototype.hasOwnProperty.call(geocodedLocations, key) &&
          !requestedGeocodesRef.current.has(key)
        ) {
          locations.set(key, coordinates.geocodeQuery);
        }
      }
    });

    if (locations.size === 0) return;
    locations.forEach((_, key) => requestedGeocodesRef.current.add(key));
    setResolvingLocations(true);

    const resolveLocations = async () => {
      let failedLocations = 0;
      for (const [key, location] of locations) {
        try {
          const result = await jobService.getMapLocationCoordinates(location);
          const hasCoordinates = Number.isFinite(result.latitude) && Number.isFinite(result.longitude);
          setGeocodedLocations((current) => ({
            ...current,
            [key]: hasCoordinates ? { lat: result.latitude, lng: result.longitude } : null,
          }));
        } catch (error) {
          console.error(`Could not resolve map location "${location}":`, error);
          setGeocodedLocations((current) => ({ ...current, [key]: null }));
          failedLocations += 1;
        } finally {
          requestedGeocodesRef.current.delete(key);
        }
      }

      setResolvingLocations(false);
      if (failedLocations > 0) {
        toast.error('Some Indian city locations could not be resolved');
      }
    };

    resolveLocations();
  }, [dbJobs, geocodedLocations]);

  const mappedItems = useMemo(() => {
    const liveMapped = dbJobs.map((job, idx) => {
      const coords = resolveJobCoordinates(job, idx);
      const geocoded = coords.geocodeQuery
        ? geocodedLocations[getGeocodeKey(coords.geocodeQuery)]
        : null;
      return {
        ...job,
        lat: coords.lat ?? geocoded?.lat ?? null,
        lng: coords.lng ?? geocoded?.lng ?? null,
        hubName: coords.hubName,
        region: coords.region,
        sector: detectSector(job),
        isCurated: false,
      };
    });

    const curatedMapped = CURATED_BLR_STARTUPS.map((item) => ({
      ...item,
      hubName: item.location,
      region: 'bangalore',
    }));

    return [...curatedMapped, ...liveMapped];
  }, [dbJobs, geocodedLocations]);

  const regionItems = useMemo(() => {
    if (mapRegion === 'bangalore' || mapRegion === 'hyderabad') {
      return mappedItems.filter((item) => item.region === mapRegion);
    }
    if (mapRegion === 'india') {
      return mappedItems.filter((item) => item.region !== 'global');
    }
    return mappedItems;
  }, [mappedItems, mapRegion]);

  const filteredItems = useMemo(() => {
    return regionItems.filter((item) => {
      if (selectedSector !== 'All' && item.sector !== selectedSector) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchText = `${item.title} ${item.company} ${item.location} ${item.hubName} ${item.sector}`.toLowerCase();
        if (!matchText.includes(q)) return false;
      }
      return true;
    });
  }, [regionItems, searchQuery, selectedSector]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [INDIA_CENTER.lat, INDIA_CENTER.lng],
      zoom: 5,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = markersLayer;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();
    markerMapRef.current = {};

    const itemsWithCoordinates = filteredItems.filter(
      (item) => Number.isFinite(item.lat) && Number.isFinite(item.lng)
    );
    itemsWithCoordinates.forEach((item) => {
      const isSelected = activePinId === item.id;
      const initial = (item.company || 'G').charAt(0).toUpperCase();
      const shortCompany = (item.company || 'Company').slice(0, 14);

      const pinHtml = `
        <div style="
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 3px 9px 3px 4px;
          border-radius: 6px;
          background: ${isSelected ? '#6870FF' : 'rgba(15, 17, 23, 0.96)'};
          border: 1px solid ${isSelected ? '#A5ADFF' : 'rgba(255, 255, 255, 0.16)'};
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.55);
          color: #F4F6FF;
          font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
          font-size: 11px;
          font-weight: 600;
          white-space: nowrap;
          transform: ${isSelected ? 'scale(1.06)' : 'scale(1)'};
          transition: transform 0.15s ease;
          cursor: pointer;
        ">
          <span style="
            width: 18px;
            height: 18px;
            border-radius: 4px;
            background: ${isSelected ? 'rgba(11, 11, 15, 0.35)' : 'rgba(255, 255, 255, 0.08)'};
            color: #F4F6FF;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            font-weight: 700;
          ">${initial}</span>
          <span>${shortCompany}</span>
        </div>
      `;

      const icon = L.divIcon({
        className: 'custom-axon-map-pin',
        html: pinHtml,
        iconSize: [120, 28],
        iconAnchor: [60, 14],
      });

      const marker = L.marker([item.lat, item.lng], { icon });

      const popupHtml = `
        <div style="
          min-width: 220px;
          max-width: 260px;
          font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
          color: #F4F6FF;
        ">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
            <span style="font-size:10px;font-weight:600;padding:2px 6px;border-radius:4px;background:rgba(255,255,255,0.06);color:#CBD0DC;border:1px solid rgba(255,255,255,0.1);">
              ${item.sector}
            </span>
            <span style="font-size:10px;color:#8A8F98;">${item.source || 'Catalog'}</span>
          </div>
          <div style="font-size:13px;font-weight:600;color:#F4F6FF;line-height:1.35;margin-bottom:2px;">
            ${item.title}
          </div>
          <div style="font-size:12px;font-weight:500;color:#868DFF;margin-bottom:4px;">
            ${item.company}
          </div>
          <div style="font-size:11px;color:#8A8F98;margin-bottom:10px;">
            ${item.hubName}
          </div>
          <a href="${safeUrl(item.url) || '#'}" target="_blank" rel="noopener noreferrer" style="
            display:block;
            text-align:center;
            padding:6px 10px;
            border-radius:6px;
            background:#F4F6FF;
            color:#0B0B0F;
            font-size:11px;
            font-weight:600;
            text-decoration:none;
          ">Open role ↗</a>
        </div>
      `;

      marker.bindPopup(popupHtml, {
        className: 'axon-dark-popup',
        closeButton: true,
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
      map.flyTo([12.9516, 77.6346], 12, { duration: 1.1 });
    } else if (region === 'hyderabad') {
      map.flyTo([17.4435, 78.3772], 12, { duration: 1.1 });
    } else if (region === 'india') {
      map.flyTo([INDIA_CENTER.lat, INDIA_CENTER.lng], 5, { duration: 1.1 });
    } else {
      map.flyTo([25.0, 15.0], 2, { duration: 1.1 });
    }
  };

  const handleFocusItem = (item) => {
    if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) {
      toast.error('No map coordinates are available for this location yet');
      return;
    }

    setActivePinId(item.id);
    const map = mapInstanceRef.current;
    if (map) {
      map.flyTo([item.lat, item.lng], Math.max(map.getZoom(), 14), { duration: 0.85 });
      const marker = markerMapRef.current[item.id];
      if (marker) {
        setTimeout(() => marker.openPopup(), 320);
      }
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <SEO
        title="Ecosystem Map — Startup & Tech Role Directory | GoAxonAI"
        description="Explore startups and live tech job openings across Bengaluru, Hyderabad, India, and global hubs on an interactive map."
        keywords="Bangalore startup map, Hyderabad tech jobs map, interactive job map, GoAxonAI"
        url="https://www.goaxonai.in/job-map"
      />

      <style>{`
        .axon-map-wrapper .leaflet-tile-pane {
          filter: invert(100%) hue-rotate(190deg) brightness(90%) contrast(94%) saturate(75%);
        }
        .axon-map-wrapper .leaflet-container {
          background: #0B0B0F !important;
        }
        .axon-dark-popup .leaflet-popup-content-wrapper {
          background: #12151D !important;
          color: #F4F6FF !important;
          border: 1px solid rgba(255, 255, 255, 0.12) !important;
          border-radius: 10px !important;
          box-shadow: 0 16px 36px rgba(0, 0, 0, 0.65) !important;
        }
        .axon-dark-popup .leaflet-popup-tip {
          background: #12151D !important;
        }
        .axon-dark-popup .leaflet-popup-close-button {
          color: #8A8F98 !important;
        }
        .custom-axon-map-pin {
          background: transparent !important;
          border: none !important;
        }
      `}</style>

      {/* Header & Filter Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-3">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F6FF]">
                Ecosystem Map
              </h1>
              <span className="text-xs font-mono text-[#8A8F98] tabular-nums">
                {filteredItems.length} mapped roles
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#8A8F98] mt-0.5">
              Geospatial index of startups and active openings across Bengaluru and Hyderabad clusters, Indian corridors, and global hubs.
            </p>
          </div>

          {/* Controls: Region Segmented Switch + Search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center bg-[#101218] p-0.5 rounded-lg border border-white/[0.08]">
              {[
                { id: 'bangalore', label: 'Bengaluru' },
                { id: 'hyderabad', label: 'Hyderabad' },
                { id: 'india', label: 'India' },
                { id: 'global', label: 'Global' },
              ].map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => handleSelectRegion(reg.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    mapRegion === reg.id
                      ? 'bg-white/[0.09] text-[#F4F6FF]'
                      : 'text-[#8A8F98] hover:text-[#E6E8F0]'
                  }`}
                >
                  {reg.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 sm:flex-initial sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#686D77] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter company, role, hub..."
                className="ws-input py-1.5 pl-8 pr-7 text-xs h-[34px]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#686D77] hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sector Filter Strip */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-2.5 overflow-x-auto">
          <div className="flex items-center gap-1.5">
            {SECTORS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSelectedSector(sec)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedSector === sec
                    ? 'bg-[#6870FF]/15 text-[#C9CEFF] border border-[#6870FF]/40'
                    : 'text-[#8A8F98] hover:text-[#F4F6FF] hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={fetchAllMapJobs}
            className="ws-btn-ghost text-xs flex-shrink-0"
            title="Sync live roles"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#6870FF]' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Unified Split Console: Map + Hairline Directory */}
      <div className="ws-panel overflow-hidden grid lg:grid-cols-12 min-h-[580px] lg:h-[calc(100vh-215px)]">
        {/* Left 7/8 Cols: Interactive Leaflet Map */}
        <div className="axon-map-wrapper lg:col-span-7 xl:col-span-8 relative bg-[#0B0B0F] min-h-[400px] lg:min-h-0 border-b lg:border-b-0 lg:border-r border-white/[0.07]">
          <div ref={mapContainerRef} className="w-full h-full min-h-[400px] z-10" />

          {resolvingLocations && (
            <div className="absolute bottom-3 left-3 z-[400] rounded-md border border-white/[0.12] bg-[#0F1117]/95 px-2.5 py-1.5 text-[11px] text-[#CBD0DC]">
              Resolving Indian city locations…
            </div>
          )}

          <button
            type="button"
            onClick={() => handleSelectRegion(mapRegion)}
            className="absolute top-3 right-3 z-[400] bg-[#0F1117]/95 hover:bg-[#171A24] border border-white/[0.12] text-xs font-medium text-[#F4F6FF] px-2.5 py-1.5 rounded-md flex items-center gap-1.5 shadow-lg transition-colors"
          >
            <Navigation className="w-3.5 h-3.5 text-[#8A8F98]" />
            Recenter
          </button>
        </div>

        {/* Right 5/4 Cols: Hairline Directory Ledger */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col min-h-0 max-h-[560px] lg:max-h-none bg-[#0E1016]">
          <div className="px-4 py-2.5 border-b border-white/[0.07] flex items-center justify-between text-xs text-[#8A8F98] bg-[#101218] flex-shrink-0">
            <span className="font-medium text-[#CBD0DC]">Directory</span>
            <span className="font-mono text-[11px] tabular-nums">{filteredItems.length} entries</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06] custom-sidebar-scroll">
            {filteredItems.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-2">
                <MapPin className="w-6 h-6 text-[#5E636E] mx-auto" />
                <p className="text-sm font-medium text-[#E6E8F0]">No matching locations</p>
                <p className="text-xs text-[#8A8F98]">
                  Clear the sector or search filter to view all mapped roles.
                </p>
                {(searchQuery || selectedSector !== 'All') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedSector('All');
                    }}
                    className="ws-btn-secondary text-xs py-1.5 px-3 mt-2"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = activePinId === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleFocusItem(item)}
                    className={`group relative px-4 py-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#6870FF]/[0.08]'
                        : 'hover:bg-white/[0.025]'
                    }`}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 inset-y-0 w-[2px] bg-[#6870FF]"
                      />
                    )}

                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-md border flex items-center justify-center text-xs font-semibold flex-shrink-0 mt-0.5 ${
                            isSelected
                              ? 'bg-[#6870FF] border-[#868DFF] text-white'
                              : 'bg-[#151821] border-white/[0.08] text-[#CBD0DC]'
                          }`}
                        >
                          {(item.company || 'G').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-[13px] font-medium text-[#F4F6FF] leading-snug truncate">
                            {item.title}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-0.5 text-xs">
                            <span className="text-[#AEB4C2] font-medium truncate">
                              {item.company}
                            </span>
                            <span className="text-[#4A4E58]">·</span>
                            <span className="text-[#686D77] text-[11px] truncate">
                              {item.sector}
                            </span>
                          </div>
                        </div>
                      </div>

                      {item.salary && item.salary !== '***' && (
                        <span className="text-[11px] font-mono text-emerald-400/90 flex-shrink-0 tabular-nums">
                          {item.salary}
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 pl-9 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#8A8F98] truncate flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#686D77] flex-shrink-0" />
                        <span className="truncate">{item.hubName}</span>
                      </span>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {!item.isCurated && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailJobId(item.id);
                            }}
                            className="px-2 py-1 rounded text-[11px] font-medium text-[#AEB4C2] hover:text-[#F4F6FF] hover:bg-white/[0.06] transition-colors"
                          >
                            Inspect
                          </button>
                        )}
                        <a
                          href={safeUrl(item.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                            isSelected
                              ? 'bg-[#F4F6FF] text-[#0B0B0F]'
                              : 'bg-white/[0.05] text-[#E6E8F0] hover:bg-white/[0.12]'
                          }`}
                        >
                          <span>Apply</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {detailJobId && (
        <JobDetailModal jobId={detailJobId} onClose={() => setDetailJobId(null)} />
      )}
    </div>
  );
}

export default JobMap;
