import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  BarChart3, 
  PieChart as PieChartIcon, 
  Map as MapIcon, 
  Table as TableIcon, 
  Download, 
  Filter, 
  RefreshCcw, 
  Search,
  CheckCircle2,
  XCircle,
  ClipboardList,
  User,
  MapPin,
  Calendar,
  Layers,
  FileSpreadsheet,
  FileText,
  X,
  Trash2,
  ChevronRight,
  Tag,
  Activity,
  CheckCircle,
  MapPin as MapPinIcon,
  Users
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactECharts from 'echarts-for-react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { fetchPqrData, PqrData, COMUNA_COORDINATES } from './services/dataService';
import { exportToExcel, exportToPdf } from './utils/exportUtils';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Fix Leaflet icons
import L from 'leaflet';

let DefaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// --- Components ---

interface KpiCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  onClick: () => void;
}

const KpiCard = ({ title, value, icon, color, onClick }: KpiCardProps) => (
  <motion.div 
    whileHover={{ y: -5 }}
    onClick={onClick}
    className="bg-white p-4 rounded-xl shadow-sm border border-natural-border border-l-4 cursor-pointer transition-all hover:shadow-md flex flex-col justify-center"
    style={{ borderLeftColor: color }}
  >
    <div className="flex items-center justify-between mb-2">
      <span className="text-[10px] uppercase tracking-wider text-natural-muted font-bold">{title}</span>
      <div className="text-natural-muted opacity-50">
        {icon}
      </div>
    </div>
    <span className="text-2xl font-bold text-natural-accent">{value}</span>
  </motion.div>
);

// Modal to show radicado codes
const RadicadoModal = ({ isOpen, onClose, title, radicados }: { isOpen: boolean, onClose: () => void, title: string, radicados: string[] }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col shadow-2xl border-t-4 border-brand-green"
      >
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h3 className="text-xl font-bold text-slate-800">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {radicados.map((code, idx) => (
              <div key={idx} className="p-3 bg-slate-50 rounded-lg text-sm font-mono text-slate-700 border border-slate-200 text-center">
                {code}
              </div>
            ))}
            {radicados.length === 0 && <p className="col-span-full text-center text-slate-400 py-10">No hay registros para mostrar.</p>}
          </div>
        </div>
        <div className="p-4 border-t border-slate-100 text-right bg-slate-50">
          <button onClick={onClose} className="px-6 py-2 bg-brand-green text-white rounded-lg hover:bg-brand-green-hover transition-colors font-bold shadow-md">
            Cerrar
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// Autocomplete Component
interface AutocompleteProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  className?: string;
  inputClassName?: string;
}

const Autocomplete = ({ options, value, onChange, placeholder, icon, className, inputClassName }: AutocompleteProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(value);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  const filteredOptions = useMemo(() => {
    if (!inputValue) return options.slice(0, 50); 
    const lowerInput = inputValue.toLowerCase();
    return options
      .filter(opt => String(opt).toLowerCase().includes(lowerInput))
      .slice(0, 50);
  }, [options, inputValue]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={cn("relative group", className)} ref={containerRef}>
      <div className="relative">
        {icon && (
          <div className={cn(
            "absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors",
            value ? "text-brand-green" : "text-gray-400 group-focus-within:text-brand-green"
          )}>
            {icon}
          </div>
        )}
        <input 
          type="text" 
          placeholder={placeholder}
          className={cn(
            "w-full bg-gray-50 border rounded-xl pl-9 pr-8 py-2.5 text-sm outline-none font-mono transition-all duration-200",
            value 
              ? "border-brand-green ring-2 ring-brand-green/10 bg-emerald-50/20 shadow-sm" 
              : "border-gray-200 hover:border-brand-green/50 focus:border-brand-green focus:shadow-[0_0_0_4px_rgba(22,163,74,0.1)] text-gray-700",
            inputClassName
          )}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
        />
        {value && (
          <div className="absolute right-9 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-brand-green shadow-[0_0_8px_rgba(22,163,74,0.5)]" />
        )}
        {inputValue && (
          <button 
            type="button"
            onClick={() => {
              setInputValue('');
              onChange('');
              setIsOpen(false);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-brand-red hover:bg-brand-red-soft transition-colors p-1 rounded-lg"
            aria-label="Limpiar búsqueda"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {isOpen && (filteredOptions.length > 0 || inputValue === '') && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 5 }}
            className="absolute z-50 w-full mt-2 bg-white border border-gray-100 rounded-xl shadow-[0_10px_25px_-5px_rgba(0,0,0,0.1)] max-h-64 overflow-y-auto overflow-x-hidden p-1"
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt === value;
                return (
                  <div 
                    key={idx}
                    className={cn(
                      "px-3 py-2.5 cursor-pointer text-sm font-mono transition-all rounded-lg mb-0.5 last:mb-0",
                      isSelected 
                        ? "bg-brand-green text-white font-bold" 
                        : "hover:bg-brand-green-soft text-gray-700 hover:text-brand-green"
                    )}
                    onClick={() => {
                      setInputValue(opt);
                      onChange(opt);
                      setIsOpen(false);
                    }}
                  >
                    {opt}
                  </div>
                );
              })
            ) : (
              <div className="px-4 py-3 text-sm text-natural-muted text-center italic">
                Sin coincidencias
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- App ---

function MapController({ center, zoom }: { center: [number, number], zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom, { animate: true });
  }, [center, zoom, map]);
  return null;
}

export default function App() {
  const [rawData, setRawData] = useState<PqrData[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  
  // Filters
  const [filters, setFilters] = useState({
    search: '',
    peticionario: '',
    comuna: '',
    responsable: '',
    estado: '',
    categoria: '',
    fechaInicio: '',
    fechaFin: ''
  });

  // Auto-populate filters based on exact Radicado search or exact Peticionario search
  useEffect(() => {
    if (filters.search && filters.search.trim() !== '') {
      const exactMatch = rawData.find(item => 
        String(item.radicado).toLowerCase() === filters.search.trim().toLowerCase()
      );
      
      if (exactMatch) {
        // Parse date for auto-population
        let dateValue = '';
        const s = String(exactMatch.fecha).trim();
        const num = Number(s);
        let dateObj: Date | null = null;
        
        if (!isNaN(num) && num > 40000 && num < 50000) {
          dateObj = new Date((num - 25569) * 86400 * 1000);
        } else if (s) {
          if (s.includes('/')) {
            const parts = s.split('/');
            if (parts.length >= 3) {
              const d = parseInt(parts[0], 10);
              const m = parseInt(parts[1], 10);
              let y = parseInt(parts[2].split(' ')[0], 10);
              if (y < 100) y += 2000;
              dateObj = new Date(y, m - 1, d);
            }
          } else {
            const d = new Date(s);
            if (!isNaN(d.getTime())) dateObj = d;
          }
        }

        if (dateObj && !isNaN(dateObj.getTime())) {
          dateValue = dateObj.toISOString().split('T')[0];
        }

        setFilters(prev => ({
          ...prev,
          peticionario: exactMatch.peticionario || prev.peticionario,
          comuna: exactMatch.comuna || prev.comuna,
          responsable: exactMatch.responsable || prev.responsable,
          estado: exactMatch.estado || prev.estado,
          categoria: exactMatch.categoria || prev.categoria,
          fechaInicio: dateValue || prev.fechaInicio,
          fechaFin: dateValue || prev.fechaFin
        }));
      }
    } else if (filters.peticionario && filters.peticionario.trim() !== '') {
      const exactMatch = rawData.find(item => 
        String(item.peticionario || '').toLowerCase() === filters.peticionario.trim().toLowerCase()
      );
      
      if (exactMatch) {
        // Parse date for auto-population
        let dateValue = '';
        const s = String(exactMatch.fecha).trim();
        const num = Number(s);
        let dateObj: Date | null = null;
        
        if (!isNaN(num) && num > 40000 && num < 50000) {
          dateObj = new Date((num - 25569) * 86400 * 1000);
        } else if (s) {
          if (s.includes('/')) {
            const parts = s.split('/');
            if (parts.length >= 3) {
              const d = parseInt(parts[0], 10);
              const m = parseInt(parts[1], 10);
              let y = parseInt(parts[2].split(' ')[0], 10);
              if (y < 100) y += 2000;
              dateObj = new Date(y, m - 1, d);
            }
          } else {
            const d = new Date(s);
            if (!isNaN(d.getTime())) dateObj = d;
          }
        }

        if (dateObj && !isNaN(dateObj.getTime())) {
          dateValue = dateObj.toISOString().split('T')[0];
        }

        setFilters(prev => ({
          ...prev,
          search: exactMatch.radicado || prev.search,
          comuna: exactMatch.comuna || prev.comuna,
          responsable: exactMatch.responsable || prev.responsable,
          estado: exactMatch.estado || prev.estado,
          categoria: exactMatch.categoria || prev.categoria,
          fechaInicio: dateValue || prev.fechaInicio,
          fechaFin: dateValue || prev.fechaFin
        }));
      }
    }
  }, [filters.search, filters.peticionario, rawData]);

  // Reset other filters when search and peticionario are empty
  useEffect(() => {
    if (!filters.search && !filters.peticionario) {
      setFilters({
        search: '',
        peticionario: '',
        comuna: '',
        responsable: '',
        estado: '',
        categoria: '',
        fechaInicio: '',
        fechaFin: ''
      });
    }
  }, [filters.search, filters.peticionario]);

  // Map Zoom State
  const [mapZoom, setMapZoom] = useState({ 
    center: [4.8133, -75.6961] as [number, number], 
    zoom: 12 
  });

  // Modal State
  const [modalData, setModalData] = useState<{isOpen: boolean, title: string, list: string[]}>({
    isOpen: false,
    title: '',
    list: []
  });

  const fetchData = async () => {
    setLoading(true);
    const data = await fetchPqrData();
    setRawData(data);
    setLastUpdate(new Date());
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    // Auto-refresh every 5 minutes
    const interval = setInterval(fetchData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const filteredData = useMemo(() => {
    return rawData.filter(item => {
      const matchesSearch = String(item.radicado).toLowerCase().includes(filters.search.toLowerCase());
      const matchesPeticionario = !filters.peticionario || String(item.peticionario || '').toLowerCase().includes(filters.peticionario.toLowerCase());
      const matchesComuna = !filters.comuna || item.comuna === filters.comuna;
      const matchesResponsable = !filters.responsable || item.responsable === filters.responsable;
      const matchesEstado = !filters.estado || item.estado === filters.estado;
      const matchesCategoria = !filters.categoria || item.categoria === filters.categoria;
      
      let matchesDate = true;
      if (filters.fechaInicio || filters.fechaFin) {
        // Use a simple date parsing for filter comparison
        const parseDate = (dStr: string) => {
          if (!dStr) return null;
          const s = String(dStr).trim();
          const num = Number(s);
          if (!isNaN(num) && num > 40000 && num < 50000) {
            return new Date((num - 25569) * 86400 * 1000);
          }
          const d = new Date(s);
          return isNaN(d.getTime()) ? null : d;
        };

        const itemDate = parseDate(item.fecha);
        if (itemDate) {
          if (filters.fechaInicio) {
            const start = new Date(filters.fechaInicio);
            if (itemDate < start) matchesDate = false;
          }
          if (filters.fechaFin) {
            const end = new Date(filters.fechaFin);
            // End of day for end date
            end.setHours(23, 59, 59, 999);
            if (itemDate > end) matchesDate = false;
          }
        }
      }

      return matchesSearch && matchesPeticionario && matchesComuna && matchesResponsable && matchesEstado && matchesCategoria && matchesDate;
    });
  }, [rawData, filters]);

  // Update map focus when searching/filtering to a single spot
  useEffect(() => {
    if (filteredData.length === 1) {
      const item = filteredData[0];
      const coords = COMUNA_COORDINATES[item.comuna.toUpperCase()] || [4.8133, -75.6961];
      setMapZoom({ center: coords as [number, number], zoom: 15 });
    } else if (filteredData.length > 1 && filteredData.length < 10) {
      // Find middle of first matching comuna
      const firstComuna = filteredData[0].comuna.toUpperCase();
      const coords = COMUNA_COORDINATES[firstComuna] || [4.8133, -75.6961];
      setMapZoom({ center: coords as [number, number], zoom: 14 });
    } else {
      setMapZoom({ center: [4.8133, -75.6961], zoom: 12 });
    }
  }, [filteredData]);

  // Options for filters
  const filterOptions = useMemo(() => {
    return {
      comunas: Array.from(new Set(rawData.map(d => d.comuna))).filter(Boolean).sort(),
      responsables: Array.from(new Set(rawData.map(d => d.responsable))).filter(Boolean).sort(),
      estados: Array.from(new Set(rawData.map(d => d.estado))).filter(Boolean).sort(),
      categorias: Array.from(new Set(rawData.map(d => d.categoria))).filter(Boolean).sort(),
      radicados: Array.from(new Set(rawData.map(d => String(d.radicado)))).filter(Boolean).sort((a, b) => (b as string).localeCompare(a as string, undefined, { numeric: true })),
      peticionarios: Array.from(new Set(rawData.map(d => String(d.peticionario || '')))).filter(Boolean).sort(),
    };
  }, [rawData]);

  // KPI Calculations
  const kpis = useMemo(() => {
    const total = filteredData.length;
    const progSi = filteredData.filter(d => d.programado?.toLowerCase() === 'si').length;
    const progNo = filteredData.filter(d => d.programado?.toLowerCase() === 'no').length;
    const ejecSi = filteredData.filter(d => d.ejecutado?.toLowerCase() === 'si').length;
    const ejecNo = filteredData.filter(d => d.ejecutado?.toLowerCase() === 'no').length;
    const notifSi = filteredData.filter(d => d.notificado?.toLowerCase() === 'si').length;
    const notifNo = filteredData.filter(d => d.notificado?.toLowerCase() === 'no').length;

    return { total, progSi, progNo, ejecSi, ejecNo, notifSi, notifNo };
  }, [filteredData]);

  const openListModal = (title: string, dataKey: keyof PqrData | 'all', value?: string) => {
    let list: string[] = [];
    if (dataKey === 'all') {
      list = filteredData.map(d => d.radicado);
    } else {
      list = filteredData
        .filter(d => String(d[dataKey]).toLowerCase() === value?.toLowerCase())
        .map(d => d.radicado);
    }
    setModalData({ isOpen: true, title, list });
  };

  // Chart Options
  const activityPieOption = useMemo(() => ({
    title: { text: '', left: 'left' },
    color: ['#5A5A40', '#10b981', '#A78BFA', '#FBBF24', '#FB7185'],
    tooltip: { trigger: 'item' },
    legend: { orient: 'vertical', right: 0, top: 'center', type: 'scroll', textStyle: { fontSize: 10, color: '#8E8E85' } },
    series: [{
      name: 'Actividad',
      type: 'pie',
      radius: ['45%', '75%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      data: Object.entries(filteredData.reduce((acc: any, curr) => {
        const key = curr.actividad || 'Sin asignar';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {})).map(([name, value]) => ({ name, value }))
    }]
  }), [filteredData]);

  const responsablePieOption = useMemo(() => ({
    title: { text: '', left: 'left' },
    color: ['#5A5A40', '#059669', '#34D399', '#D1FAE5'],
    tooltip: { trigger: 'item' },
    legend: { orient: 'vertical', right: 0, top: 'center', type: 'scroll', textStyle: { fontSize: 10, color: '#8E8E85' } },
    series: [{
      name: 'Responsable',
      type: 'pie',
      radius: '80%',
      itemStyle: { borderRadius: 4 },
      label: { show: false },
      data: Object.entries(filteredData.reduce((acc: any, curr) => {
        const key = curr.responsable || 'Sin asignar';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {})).map(([name, value]) => ({ name, value }))
    }]
  }), [filteredData]);

  const getHorizontalBarOption = (title: string, groupKey: keyof PqrData, statusKey: keyof PqrData) => {
    const groups = Array.from(new Set(filteredData.map(d => String(d[groupKey])).filter(Boolean))).sort();
    const dataSi: number[] = [];
    const dataNo: number[] = [];
    const percentagesSi: string[] = [];
    const percentagesNo: string[] = [];

    groups.forEach(g => {
      const groupItems = filteredData.filter(d => String(d[groupKey]) === g);
      const siCount = groupItems.filter(d => String(d[statusKey]).toLowerCase() === 'si').length;
      const noCount = groupItems.filter(d => String(d[statusKey]).toLowerCase() === 'no').length;
      const total = siCount + noCount;
      
      dataSi.push(siCount);
      dataNo.push(noCount);
      percentagesSi.push(total > 0 ? `${((siCount / total) * 100).toFixed(1)}%` : '0%');
      percentagesNo.push(total > 0 ? `${((noCount / total) * 100).toFixed(1)}%` : '0%');
    });

    return {
      title: { text: '', left: 'left' },
      tooltip: { 
        trigger: 'axis', 
        axisPointer: { type: 'shadow' },
        formatter: (params: any) => {
          const g = params[0].name;
          const si = params[0].value;
          const no = params[1].value;
          const total = si + no;
          const sip = total > 0 ? ((si / total) * 100).toFixed(1) : 0;
          const nop = total > 0 ? ((no / total) * 100).toFixed(1) : 0;
          return `<b>${g}</b><br/>SI: ${si} (${sip}%)<br/>NO: ${no} (${nop}%)`;
        }
      },
      legend: { bottom: 0, textStyle: { fontSize: 10, color: '#8E8E85' } },
      grid: { left: '3%', right: '10%', bottom: '15%', top: '5%', containLabel: true },
      xAxis: { type: 'value', splitLine: { show: true, lineStyle: { type: 'dashed', color: '#E6E6DF' } } },
      yAxis: { type: 'category', data: groups, axisLabel: { fontSize: 9, color: '#8E8E85' } },
      series: [
        {
          name: 'SI',
          type: 'bar',
          stack: 'total',
          itemStyle: { color: '#10b981' },
          label: { show: true, position: 'insideRight', formatter: (p: any) => `${percentagesSi[p.dataIndex]}`, color: '#fff', fontSize: 9 },
          data: dataSi
        },
        {
          name: 'NO',
          type: 'bar',
          stack: 'total',
          itemStyle: { color: '#fb7185' },
          label: { show: true, position: 'insideRight', formatter: (p: any) => `${percentagesNo[p.dataIndex]}`, color: '#fff', fontSize: 9 },
          data: dataNo
        }
      ]
    };
  };

  // Map Data
  const mapCenter: [number, number] = [4.8133, -75.6961];
  const mapData = useMemo(() => {
    const comunaCounts = filteredData.reduce((acc: any, curr) => {
      const c = curr.comuna.toUpperCase();
      if (!acc[c]) acc[c] = { total: 0, si: 0, no: 0 };
      acc[c].total += 1;
      if (curr.ejecutado.toLowerCase() === 'si') acc[c].si += 1;
      else if (curr.ejecutado.toLowerCase() === 'no') acc[c].no += 1;
      return acc;
    }, {});

    return Object.entries(comunaCounts).map(([name, stats]: [string, any]) => {
      const coords = COMUNA_COORDINATES[name] || mapCenter;
      return { name, coords, ...stats };
    });
  }, [filteredData]);

  const responsableRanking = useMemo(() => {
    const counts = filteredData.reduce((acc: any, curr) => {
      const key = curr.responsable || 'Sin asignar';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts)
      .sort((a: any, b: any) => b[1] - a[1])
      .slice(0, 5);
  }, [filteredData]);

  const timelineOption = useMemo(() => {
    // 1. Robust Date Parsing and Grouping by Month (YYYY-MM-01)
    const monthlyCounts: Record<string, number> = {};
    
    filteredData.forEach(curr => {
      let s = String(curr.fecha).trim();
      if (!s || s === 'undefined' || s === 'null' || s === '') return;

      let date: Date | null = null;
      
      // Clean string: remove time component if present (e.g. "2023-01-01 00:00:00")
      const datePart = s.split(' ')[0].split('T')[0];

      // Rule 1: Handle Excel numeric dates (e.g. 45312)
      // Range 43000 (~2017) to 47000 (~2028) is safe for current PQR data
      const num = Number(s);
      if (!isNaN(num) && num > 43000 && num < 47000) {
        date = new Date((num - 25569) * 86400 * 1000);
      } 
      // Rule 2: Handle DD/MM/YYYY or D/M/YY
      else if (datePart.includes('/')) {
        const parts = datePart.split('/');
        if (parts.length >= 3) {
          const d = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10);
          let y = parseInt(parts[2], 10);
          if (y < 100) y += 2000;
          if (!isNaN(d) && !isNaN(m) && !isNaN(y) && y >= 2000 && y < 2100) {
            date = new Date(y, m - 1, 1);
          }
        }
      } 
      // Rule 3: Handle YYYY-MM-DD or other dash formats
      else if (datePart.includes('-')) {
        const parts = datePart.split('-');
        if (parts.length >= 3) {
          // Check if first part or last part is year
          const p0 = parseInt(parts[0], 10);
          const p2 = parseInt(parts[2], 10);
          
          if (p0 > 2000 && p0 < 2100) { // YYYY-MM-DD
            date = new Date(p0, parseInt(parts[1], 10) - 1, 1);
          } else if (p2 > 2000 && p2 < 2100) { // DD-MM-YYYY
            date = new Date(p2, parseInt(parts[1], 10) - 1, 1);
          }
        }
      }
      
      // Fallback
      if (!date) {
        const parsed = new Date(s);
        if (!isNaN(parsed.getTime())) {
          const y = parsed.getFullYear();
          if (y >= 2000 && y < 2100) {
            date = new Date(y, parsed.getMonth(), 1);
          }
        }
      }

      if (date && !isNaN(date.getTime())) {
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`;
        monthlyCounts[key] = (monthlyCounts[key] || 0) + 1;
      }
    });

    // 2. Sort months and calculate Cumulative Total (Running Total)
    const sortedMonthKeys = Object.keys(monthlyCounts).sort();
    
    let runningTotal = 0;
    const finalSeriesData = sortedMonthKeys.map(key => {
      const count = monthlyCounts[key];
      runningTotal += count;
      return [new Date(key).getTime(), runningTotal];
    });

    // 3. ECharts Configuration (Blue Time Series Area Chart)
    return {
      title: { 
        text: 'Evolución Acumulada de PQR en el Tiempo', 
        left: 'center',
        top: 10,
        textStyle: { color: '#1e3a8a', fontSize: 16, fontWeight: 'bold' } 
      },
      tooltip: { 
        trigger: 'axis',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: '#3b82f6',
        borderWidth: 1,
        formatter: (params: any) => {
          const date = new Date(params[0].value[0]);
          const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
          return `<div style="padding: 5px;">
            <b style="color: #1e3a8a;">${months[date.getMonth()]} ${date.getFullYear()}</b><br/>
            <span style="color: #64748b;">Nuevos PQR:</span> <b style="color: #475569;">${monthlyCounts[`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`]}</b><br/>
            <span style="color: #64748b;">Total acumulado:</span> <b style="color: #2563eb; font-size: 14px;">${params[0].value[1]}</b>
          </div>`;
        }
      },
      grid: { left: '5%', right: '5%', bottom: '15%', top: '70', containLabel: true },
      xAxis: { 
        type: 'time',
        boundaryGap: false,
        axisLabel: { 
          color: '#64748b',
          fontSize: 11,
          formatter: (value: number) => {
            const date = new Date(value);
            const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
            return `${months[date.getMonth()]} ${date.getFullYear()}`;
          }
        },
        axisLine: { lineStyle: { color: '#cbd5e1' } },
        splitLine: { show: false }
      },
      yAxis: { 
        type: 'value',
        name: 'TOTAL RADICADOS',
        nameTextStyle: { color: '#64748b', fontWeight: 'bold', padding: [0, 0, 10, 0] },
        splitLine: { lineStyle: { type: 'dashed', color: '#f1f5f9' } },
        axisLabel: { color: '#64748b', fontSize: 11 },
        axisLine: { show: false }
      },
      dataZoom: [
        { type: 'inside', start: 0, end: 100 },
        { 
          type: 'slider', 
          bottom: 10, 
          height: 25, 
          borderColor: 'transparent',
          backgroundColor: '#eff6ff',
          fillerColor: 'rgba(59, 130, 246, 0.1)',
          handleStyle: { color: '#3b82f6' },
          textStyle: { color: '#64748b' }
        }
      ],
      series: [{
        name: 'PQR Acumulados',
        data: finalSeriesData,
        type: 'line',
        smooth: 0.4,
        symbol: 'circle',
        symbolSize: 10,
        showSymbol: true,
        itemStyle: { color: '#2563eb', borderWidth: 2, borderColor: '#fff' },
        lineStyle: { width: 4, color: '#2563eb' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(37, 99, 235, 0.4)' },
              { offset: 1, color: 'rgba(37, 99, 235, 0)' }
            ]
          }
        },
        emphasis: {
          scale: true,
          itemStyle: { borderWidth: 4 }
        }
      }]
    };
  }, [filteredData]);

  if (loading && rawData.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <RefreshCcw className="animate-spin text-brand-green" size={48} />
          <p className="text-slate-600 font-medium">Cargando datos del dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-12 font-sans overflow-x-hidden">
      {/* Header */}
      <header className="bg-white border-b border-natural-border sticky top-0 z-40 px-6 py-4 shadow-sm">
        <div className="max-w-screen-2xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-6">
            <img 
              src="https://www.pereira.gov.co/info/pereira_se/media/bloqueheader1137.png" 
              alt="Alcaldía de Pereira" 
              className="h-12 sm:h-16 w-auto object-contain transition-transform hover:scale-105 duration-300"
              referrerPolicy="no-referrer"
            />
            <div className="flex flex-col gap-0.5 relative">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight">
                <span className="text-gray-700">Dashboard de Seguimiento</span>{" "}
                <span className="text-brand-green">PQR</span>
              </h1>
              <p className="text-[10px] sm:text-xs md:text-sm text-gray-500 font-medium ml-0.5">
                Gestión Administrativa de Radicados • Pereira
              </p>
              <div className="absolute -bottom-3 sm:-bottom-4 left-0 w-full h-1 bg-gradient-to-r from-brand-green to-brand-red rounded-full opacity-30" />
            </div>
          </div>
          <div className="flex items-center gap-4 lg:gap-8">
            {/* Logo Placeholder */}
            <div className="hidden lg:flex items-center gap-3 border-l border-gray-100 pl-8 h-12">
               <div className="flex flex-col items-end">
                  <span className="text-brand-green font-black text-xl leading-none">PARQUES</span>
                  <span className="text-brand-red font-bold text-xs leading-none tracking-widest">PEREIRA</span>
               </div>
               <div className="h-10 w-10 bg-gradient-to-br from-brand-green to-brand-green-hover rounded-2xl flex items-center justify-center text-white font-serif italic text-2xl shadow-lg rotate-3">
                  P
               </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden xl:block">
                <Autocomplete 
                  options={filterOptions.radicados}
                  value={filters.search}
                  onChange={(val) => setFilters(f => ({ ...f, search: val }))}
                  placeholder="N° Radicado..."
                  icon={<Search size={18} />}
                  className="w-56"
                  inputClassName="bg-gray-50 rounded-xl px-4 border border-gray-200 focus:border-brand-green focus:ring-4 focus:ring-brand-green/10 transition-all pl-10"
                />
              </div>
              <button 
                onClick={() => exportToPdf(filteredData, 'PQR_Pereira', 'Reporte PQR Parques Pereira')}
                className="flex items-center gap-2 bg-brand-red text-white px-5 py-2.5 rounded-xl hover:bg-brand-red-hover hover:shadow-lg hover:shadow-brand-red/20 transition-all text-sm font-bold active:scale-95 shadow-sm"
              >
                <FileText size={20} />
                <span className="hidden sm:inline">Exportar PDF</span>
              </button>
              <button 
                onClick={() => exportToExcel(filteredData, 'PQR_Pereira')}
                className="flex items-center gap-2 bg-brand-green text-white px-5 py-2.5 rounded-xl hover:bg-brand-green-hover hover:shadow-lg hover:shadow-brand-green/20 transition-all text-sm font-bold active:scale-95 shadow-sm"
              >
                <FileSpreadsheet size={20} />
                <span className="hidden sm:inline">Exportar Excel</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-screen-2xl mx-auto p-6 space-y-6">
        {/* Dynamic Filters Section */}
        <section className="bg-white p-8 rounded-3xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border border-gray-100 transition-all duration-300">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 border-b border-gray-50 pb-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 text-brand-green font-bold uppercase text-xs tracking-[0.2em]">
                <div className="p-2 bg-emerald-50 rounded-xl">
                  <Filter size={18} />
                </div>
                <h2>Filtros Dinámicos</h2>
              </div>
              <p className="text-[10px] text-gray-400 font-medium ml-12">Gestiona y segmenta la información en tiempo real</p>
            </div>
            
            <div className="flex items-center gap-3 w-full sm:w-auto">
              {Object.values(filters).some(v => v !== '') && (
                <button 
                  onClick={() => setFilters({
                    search: '',
                    peticionario: '',
                    comuna: '',
                    responsable: '',
                    estado: '',
                    categoria: '',
                    fechaInicio: '',
                    fechaFin: ''
                  })}
                  className="flex-1 sm:flex-none bg-brand-red text-white hover:bg-brand-red-hover hover:shadow-lg hover:shadow-brand-red/20 px-5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all transition-duration-200 active:scale-95"
                >
                  <Trash2 size={14} />
                  Limpiar Búsqueda
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-10">
            <div className="space-y-3 flex flex-col group">
              <div className="flex items-center gap-2 px-1">
                <Search size={18} className={cn("transition-colors", filters.search ? "text-brand-green" : "text-gray-400 group-hover:text-brand-green")} />
                <label className="text-[11px] font-bold text-gray-600 uppercase tracking-widest">N° Radicado</label>
                {filters.search && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-green ring-2 ring-brand-green/20 shadow-sm" />}
              </div>
              <Autocomplete 
                options={filterOptions.radicados}
                value={filters.search}
                onChange={(val) => setFilters(f => ({ ...f, search: val }))}
                placeholder="Ej: 3393"
                icon={<Search size={16} />}
              />
            </div>

            <div className="space-y-3 flex flex-col group">
              <div className="flex items-center gap-2 px-1">
                <Users size={18} className={cn("transition-colors", filters.peticionario ? "text-brand-green" : "text-gray-400 group-hover:text-brand-green")} />
                <label className="text-[11px] font-bold text-gray-600 uppercase tracking-widest">Peticionario</label>
                {filters.peticionario && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-green ring-2 ring-brand-green/20 shadow-sm" />}
              </div>
              <Autocomplete 
                options={filterOptions.peticionarios}
                value={filters.peticionario}
                onChange={(val) => setFilters(f => ({ ...f, peticionario: val }))}
                placeholder="Buscar por peticionario..."
                icon={<Users size={16} />}
              />
            </div>
            
            {[
              { id: 'comuna', label: 'Comuna', options: filterOptions.comunas, placeholder: 'Todas las comunas', icon: MapPin },
              { id: 'responsable', label: 'Responsable', options: filterOptions.responsables, placeholder: 'Todos los responsables', icon: User },
              { id: 'estado', label: 'Estado', options: filterOptions.estados, placeholder: 'Todos los estados', icon: Activity },
              { id: 'categoria', label: 'Categoría', options: filterOptions.categorias, placeholder: 'Todas las categorías', icon: Tag }
            ].map((filt) => (
              <div key={filt.id} className="space-y-3 flex flex-col group">
                <div className="flex items-center gap-2 px-1">
                  <filt.icon size={18} className={cn("transition-colors", filters[filt.id as keyof typeof filters] ? "text-brand-green" : "text-gray-400 group-hover:text-brand-green")} />
                  <label className="text-[11px] font-bold text-gray-600 uppercase tracking-widest">{filt.label}</label>
                  {filters[filt.id as keyof typeof filters] && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-green ring-2 ring-brand-green/20 shadow-sm" />}
                </div>
                <div className="relative">
                  <select 
                    className={cn(
                      "w-full bg-gray-50 border rounded-xl px-4 py-3 text-sm outline-none transition-all duration-300 appearance-none",
                      filters[filt.id as keyof typeof filters]
                        ? "border-brand-green ring-2 ring-brand-green/10 bg-emerald-50/20 text-brand-green font-bold"
                        : "border-gray-200 hover:border-brand-green/50 focus:border-brand-green focus:shadow-[0_0_0_4px_rgba(22,163,74,0.1)] text-gray-700"
                    )}
                    value={filters[filt.id as keyof typeof filters]}
                    onChange={(e) => setFilters(f => ({ ...f, [filt.id]: e.target.value }))}
                  >
                    <option value="">{filt.placeholder}</option>
                    {filt.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 group-hover:text-brand-green transition-colors">
                    <ChevronRight size={14} className="rotate-90" />
                  </div>
                </div>
              </div>
            ))}

            <div className="space-y-3 flex flex-col group">
              <div className="flex items-center gap-2 px-1">
                <Calendar size={18} className={cn("transition-colors", filters.fechaInicio ? "text-brand-green" : "text-gray-400 group-hover:text-brand-green")} />
                <label className="text-[11px] font-bold text-gray-600 uppercase tracking-widest">Desde</label>
                {filters.fechaInicio && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-green ring-2 ring-brand-green/20 shadow-sm" />}
              </div>
              <input 
                type="date"
                className={cn(
                  "w-full bg-gray-50 border rounded-xl px-4 py-3 text-sm outline-none transition-all duration-300",
                  filters.fechaInicio
                    ? "border-brand-green ring-2 ring-brand-green/10 bg-emerald-50/20 text-brand-green font-bold shadow-sm"
                    : "border-gray-200 hover:border-brand-green/50 focus:border-brand-green focus:shadow-[0_0_0_4px_rgba(22,163,74,0.1)] text-gray-700"
                )}
                value={filters.fechaInicio}
                onChange={(e) => setFilters(f => ({ ...f, fechaInicio: e.target.value }))}
              />
            </div>

            <div className="space-y-3 flex flex-col group">
              <div className="flex items-center gap-2 px-1">
                <Calendar size={18} className={cn("transition-colors", filters.fechaFin ? "text-brand-green" : "text-gray-400 group-hover:text-brand-green")} />
                <label className="text-[11px] font-bold text-gray-600 uppercase tracking-widest">Hasta</label>
                {filters.fechaFin && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-green ring-2 ring-brand-green/20 shadow-sm" />}
              </div>
              <input 
                type="date"
                className={cn(
                  "w-full bg-gray-50 border rounded-xl px-4 py-3 text-sm outline-none transition-all duration-300",
                  filters.fechaFin
                    ? "border-brand-green ring-2 ring-brand-green/10 bg-emerald-50/20 text-brand-green font-bold shadow-sm"
                    : "border-gray-200 hover:border-brand-green/50 focus:border-brand-green focus:shadow-[0_0_0_4px_rgba(22,163,74,0.1)] text-gray-700"
                )}
                value={filters.fechaFin}
                onChange={(e) => setFilters(f => ({ ...f, fechaFin: e.target.value }))}
              />
            </div>
          </div>
        </section>

        {/* KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
          <KpiCard 
            title="Total Radicados" 
            value={kpis.total} 
            icon={<ClipboardList size={22} />} 
            color="#5A5A40" 
            onClick={() => openListModal('Todos los Radicados', 'all')}
          />
          <KpiCard 
            title="Programado SI" 
            value={kpis.progSi} 
            icon={<CheckCircle2 size={22} />} 
            color="#10b981" 
            onClick={() => openListModal('Radicados Programados (SI)', 'programado', 'SI')}
          />
          <KpiCard 
            title="Programado NO" 
            value={kpis.progNo} 
            icon={<XCircle size={22} />} 
            color="#fb7185" 
            onClick={() => openListModal('Radicados Programados (NO)', 'programado', 'NO')}
          />
          <KpiCard 
            title="Ejecutado SI" 
            value={kpis.ejecSi} 
            icon={<CheckCircle2 size={22} />} 
            color="#10b981" 
            onClick={() => openListModal('Radicados Ejecutados (SI)', 'ejecutado', 'SI')}
          />
          <KpiCard 
            title="Ejecutado NO" 
            value={kpis.ejecNo} 
            icon={<XCircle size={22} />} 
            color="#fb7185" 
            onClick={() => openListModal('Radicados Ejecutados (NO)', 'ejecutado', 'NO')}
          />
          <KpiCard 
            title="Notificado SI" 
            value={kpis.notifSi} 
            icon={<CheckCircle2 size={22} />} 
            color="#10b981" 
            onClick={() => openListModal('Radicados Notificados (SI)', 'notificado', 'SI')}
          />
          <KpiCard 
            title="Notificado NO" 
            value={kpis.notifNo} 
            icon={<XCircle size={22} />} 
            color="#fb7185" 
            onClick={() => openListModal('Radicados Notificados (NO)', 'notificado', 'NO')}
          />
        </section>

        {/* Charts & Map Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Map Section 1: Bubble Map */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-natural-border">
            <div className="flex items-center gap-2 mb-6 border-b border-natural-border pb-4 uppercase text-xs font-bold tracking-widest text-natural-accent">
              <MapIcon size={18} />
              <h2>Concentración por Comuna (Burbujas)</h2>
            </div>
            <div className="relative rounded-xl overflow-hidden shadow-sm border border-natural-border">
              <MapContainer center={mapCenter} zoom={12} style={{ height: '400px', width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <MapController center={mapZoom.center} zoom={mapZoom.zoom} />
                {mapData.map((marker: any, idx) => (
                  <CircleMarker 
                    key={idx}
                    center={marker.coords}
                    radius={Math.min(30, 8 + marker.total / 1.5)}
                    pathOptions={{ 
                      fillColor: marker.si > marker.no ? '#10b981' : '#ef4444', 
                      color: '#fff', 
                      weight: 2, 
                      fillOpacity: 0.7 
                    }}
                  >
                    <Popup>
                      <div className="font-sans">
                        <p className="font-bold border-b pb-1 mb-1">{marker.name}</p>
                        <p>Total Radicados: <b>{marker.total}</b></p>
                        <p>Ejecutados SI: <span className="text-emerald-600 font-bold">{marker.si}</span></p>
                        <p>Ejecutados NO: <span className="text-rose-600 font-bold">{marker.no}</span></p>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
              </MapContainer>
            </div>
            <p className="mt-4 text-xs text-slate-400 italic">El tamaño indica el volumen de radicados. El color indica el estado predominante.</p>
          </section>

          {/* Map Section 2: Heatmap Simulation */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-natural-border">
            <div className="flex items-center gap-2 mb-6 border-b border-natural-border pb-4 uppercase text-xs font-bold tracking-widest text-natural-accent">
              <RefreshCcw size={18} />
              <h2>Mapa de Calor (Densidad)</h2>
            </div>
            <div className="relative rounded-xl overflow-hidden shadow-sm border border-natural-border">
              <MapContainer center={mapCenter} zoom={12} style={{ height: '400px', width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <MapController center={mapZoom.center} zoom={mapZoom.zoom} />
                {mapData.map((marker: any, idx) => (
                  <React.Fragment key={idx}>
                    {/* Layered circles to simulate heat */}
                    <CircleMarker 
                      center={marker.coords}
                      radius={Math.min(60, 20 + marker.total)}
                      pathOptions={{ fillColor: '#fbbf24', color: 'transparent', fillOpacity: 0.2 }}
                    />
                    <CircleMarker 
                      center={marker.coords}
                      radius={Math.min(40, 15 + marker.total / 2)}
                      pathOptions={{ fillColor: '#f97316', color: 'transparent', fillOpacity: 0.3 }}
                    />
                    <CircleMarker 
                      center={marker.coords}
                      radius={Math.min(20, 10 + marker.total / 4)}
                      pathOptions={{ fillColor: '#ef4444', color: 'transparent', fillOpacity: 0.5 }}
                    />
                  </React.Fragment>
                ))}
              </MapContainer>
            </div>
            <p className="mt-4 text-xs text-slate-400 italic">Visualización por intensidad de calor según densidad de radicados.</p>
          </section>

          {/* Activity Pie Chart */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-natural-border">
            <div className="flex items-center gap-2 mb-6 border-b border-natural-border pb-4 uppercase text-xs font-bold tracking-widest text-natural-accent">
              <PieChartIcon size={18} />
              <h2>Clases de Actividades</h2>
            </div>
            <div className="chart-container">
              <ReactECharts 
                option={activityPieOption} 
                className="h-full"
                style={{ height: '500px' }}
              />
            </div>
          </section>

          {/* Timeline Chart */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-natural-border">
            <div className="flex items-center gap-2 mb-6 border-b border-natural-border pb-4 uppercase text-xs font-bold tracking-widest text-natural-accent">
              <Calendar size={18} />
              <h2>Línea de Tiempo de Radicados</h2>
            </div>
            <div className="chart-container">
              <ReactECharts 
                option={timelineOption} 
                className="h-full"
                style={{ height: '500px' }}
              />
            </div>
          </section>

          {/* Responsable Ranking & Pie */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-natural-border">
             <div className="flex items-center gap-2 mb-6 border-b border-natural-border pb-4 uppercase text-xs font-bold tracking-widest text-natural-accent">
              <User size={18} />
              <h2>Ranking de Responsables</h2>
            </div>
            <div className="space-y-4 mb-6">
              {responsableRanking.map(([name, count]: any, idx) => (
                <div key={idx} className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-natural-surface text-natural-accent flex items-center justify-center font-bold text-xs border border-natural-border">
                    #{idx + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium text-natural-text">{name}</span>
                      <span className="text-sm font-bold text-natural-accent">{count}</span>
                    </div>
                    <div className="w-full bg-natural-surface h-2 rounded-full overflow-hidden">
                       <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${(count / Number(responsableRanking[0][1])) * 100}%` }}
                        className="bg-natural-accent h-full"
                       />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="chart-container border-t border-natural-border pt-4">
              <ReactECharts 
                option={responsablePieOption} 
                className="h-full"
                style={{ height: '400px' }}
              />
            </div>
          </section>

          {/* Ejecutados by Comuna Bar */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-natural-border xl:col-span-2">
            <div className="flex items-center gap-2 mb-6 border-b border-natural-border pb-4 uppercase text-xs font-bold tracking-widest text-natural-accent">
              <Layers size={18} />
              <h2>Ejecutados (SI vs NO) por Comuna</h2>
            </div>
            <div className="bar-chart-container overflow-y-auto">
              <ReactECharts 
                option={getHorizontalBarOption('Estado de Ejecución por Comuna', 'comuna', 'ejecutado')} 
                style={{ height: '1000px' }}
              />
            </div>
          </section>

          {/* Programados by Comuna Bar */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 xl:col-span-2">
            <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
              <Calendar size={20} className="text-emerald-600" />
              <h2 className="text-lg font-bold">Programados (SI vs NO) por Comuna</h2>
            </div>
            <div className="bar-chart-container overflow-y-auto">
              <ReactECharts 
                option={getHorizontalBarOption('Estado de Programación por Comuna', 'comuna', 'programado')} 
                style={{ height: '1000px' }}
              />
            </div>
          </section>

          {/* Notificados by Responsable Bar */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 xl:col-span-2">
            <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
              <User size={20} className="text-emerald-600" />
              <h2 className="text-lg font-bold">Notificados (SI vs NO) por Responsable</h2>
            </div>
            <div className="bar-chart-container overflow-y-auto">
              <ReactECharts 
                option={getHorizontalBarOption('Estado de Notificación por Responsable', 'responsable', 'notificado')} 
                style={{ height: '800px' }}
              />
            </div>
          </section>
        </div>

        {/* Console Table */}
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-natural-border w-full overflow-hidden">
          <div className="flex items-center justify-between mb-6 border-b border-natural-border pb-4">
            <div className="flex items-center gap-2 uppercase text-xs font-bold tracking-widest text-natural-accent">
              <TableIcon size={18} />
              <h2 className="">Consolidado de Radicados</h2>
            </div>
            <div className="text-[10px] text-natural-muted font-bold">
              MOSTRANDO {filteredData.length} REGISTROS
            </div>
          </div>
          <div className="overflow-x-auto w-full">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-natural-surface text-natural-muted uppercase text-[10px] font-bold tracking-wider">
                  <th className="px-4 py-3 border-b border-natural-border">Radicado</th>
                  <th className="px-4 py-3 border-b border-natural-border">Peticionario</th>
                  <th className="px-4 py-3 border-b border-natural-border">Comuna</th>
                  <th className="px-4 py-3 border-b border-natural-border">Actividad</th>
                  <th className="px-4 py-3 border-b border-natural-border">Categoría</th>
                  <th className="px-4 py-3 border-b border-natural-border">Ejecutado</th>
                  <th className="px-4 py-3 border-b border-natural-border">Estado</th>
                  <th className="px-4 py-3 border-b border-natural-border">Fecha</th>
                  <th className="px-4 py-3 border-b border-natural-border">Responsable</th>
                  <th className="px-4 py-3 border-b border-natural-border">Programado</th>
                  <th className="px-4 py-3 border-b border-natural-border">Notificado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-natural-border">
                {filteredData.slice(0, 100).map((row, idx) => (
                  <tr key={idx} className="hover:bg-natural-surface transition-colors">
                    <td className="px-4 py-3 font-mono font-medium text-natural-accent whitespace-nowrap">{row.radicado}</td>
                    <td className="px-4 py-3 text-natural-text opacity-80 font-medium whitespace-nowrap">{row.peticionario || 'N/A'}</td>
                    <td className="px-4 py-3 text-natural-text opacity-80">{row.comuna}</td>
                    <td className="px-4 py-3 text-natural-text opacity-80 truncate max-w-[200px]">{row.actividad}</td>
                    <td className="px-4 py-3 text-natural-text opacity-80">{row.categoria}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        "px-1.5 py-0.5 rounded text-[10px] font-bold uppercase",
                        row.ejecutado.toLowerCase() === 'si' ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                      )}>
                        {row.ejecutado}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-natural-text opacity-80">{row.estado}</td>
                    <td className="px-4 py-3 text-natural-text opacity-80 whitespace-nowrap">{row.fecha}</td>
                    <td className="px-4 py-3 text-natural-text opacity-80 whitespace-nowrap">{row.responsable}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        "px-1.5 py-0.5 rounded text-[10px] font-bold uppercase",
                        row.programado.toLowerCase() === 'si' ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-natural-surface text-natural-muted border border-natural-border"
                      )}>
                        {row.programado}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        "px-1.5 py-0.5 rounded text-[10px] font-bold uppercase",
                        row.notificado.toLowerCase() === 'si' ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-natural-surface text-natural-muted border border-natural-border"
                      )}>
                        {row.notificado}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredData.length > 100 && (
              <div className="p-4 text-center text-slate-400 text-xs italic">
                Mostrando los primeros 100 registros. Use filtros para refinar la búsqueda.
              </div>
            )}
            {filteredData.length === 0 && (
              <div className="p-12 text-center text-slate-400">
                No se encontraron registros con los filtros aplicados.
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer Info bar */}
      <footer className="max-w-screen-2xl mx-auto px-6 py-4 flex flex-col sm:flex-row justify-between items-center text-[10px] text-natural-muted font-bold uppercase tracking-widest">
        <div className="flex gap-4">
          <span>● Última actualización: {lastUpdate.toLocaleTimeString()}</span>
          <span>● Filtros activos: {Object.values(filters).filter(v => v !== '').length || 'Ninguno'}</span>
        </div>
        <div className="flex gap-2 items-center mt-2 sm:mt-0">
          <span className="px-2 py-0.5 bg-natural-border rounded text-natural-accent">Pereira Gestión Administrativa</span>
          <span>Visualización Optimizada G.C.</span>
        </div>
      </footer>

      {/* Modal Tooltip */}
      <RadicadoModal 
        isOpen={modalData.isOpen} 
        onClose={() => setModalData(m => ({ ...m, isOpen: false }))}
        title={modalData.title}
        radicados={modalData.list}
      />

      {/* Mobile Search Bar Float */}
      <div className="fixed bottom-6 right-6 lg:hidden flex gap-2">
         <button 
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="bg-natural-accent p-4 rounded-full text-white shadow-xl hover:scale-110 active:scale-95 transition-all"
         >
            <Search size={24} />
         </button>
      </div>
    </div>
  );
}
