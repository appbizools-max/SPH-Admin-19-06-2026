import { useState, useEffect, useRef } from 'react';
import { auth, db, storage } from '../../firebase';
import { signOut } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, query, where, getDocs, addDoc, doc, updateDoc, onSnapshot, serverTimestamp, orderBy, limit, startAfter } from 'firebase/firestore';
import { generateRegistrationId } from '../../utils/idGenerator';
import {
  LogOut, Users, Plus, Upload, X, Eye, FileText, CheckCircle2,
  Clock, Briefcase, Calendar, Phone, Mail, User, BookOpen,
  MapPin, Check, Trash2, Coins, Search, FilePen, Download, Send, ArrowRight, Lock,
  MessageCircle, CalendarClock, Building2, Stethoscope, RefreshCw, CalendarPlus, UserSearch, Megaphone, ChevronDown
} from 'lucide-react';
import logo from '../../assets/SPH ADMIN.png';
import { useAuth } from '../../contexts/AuthContext';
import PackageMembers from './PackageMembers';
import ShippingForm from './ShippingForm';
import RewardPointClaim from './RewardPointClaim';
// Configure your Razorpay Keys here for direct walk-in payments:
const RAZORPAY_KEY_ID = 'rzp_test_SvVDajnY9Rt7H3';
const RAZORPAY_KEY_SECRET = '29fAlDTfkRnB00t2FKv5GAlK';
// Inverted base64 app icon logo for PDF header
const APP_ICON_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAARkAAAEZCAIAAAAscsZAAAAACXBIWXMAABJ0AAASdAHeZh94AAAFXGlUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPD94cGFja2V0IGJlZ2luPSfvu78nIGlkPSdXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQnPz4KPHg6eG1wbWV0YSB4bWxuczp4PSdhZG9iZTpuczptZXRhLyc+CjxyZGY6UkRGIHhtbG5zOnJkZj0naHR0cDovL3d3dy53My5vcmcvMTk5OS8wMi8yMi1yZGYtc3ludGF4LW5zIyc+CgogPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycKICB4bWxuczpBdHRyaWI9J2h0dHA6Ly9ucy5hdHRyaWJ1dGlvbi5jb20vYWRzLzEuMC8nPgogIDxBdHRyaWI6QWRzPgogICA8cmRmOlNlcT4KICAgIDxyZGY6bGkgcmRmOnBhcnNlVHlwZT0nUmVzb3VyY2UnPgogICAgIDxBdHRyaWI6Q3JlYXRlZD4yMDI2LTA1LTMxPC9BdHRyaWI6Q3JlYXRlZD4KICAgICA8QXR0cmliOkRhdGE+eyZxdW90O2RvYyZxdW90OzomcXVvdDtEQUhGYUk0MkVhcyZxdW90OywmcXVvdDt1c2VyJnF1b3Q7OiZxdW90O1VBRkhvNTkwX0xVJnF1b3Q7LCZxdW90O2JyYW5kJnF1b3Q7OiZxdW90O0plZXZhbiBSZWRkeSZxdW90O308L0F0dHJpYjpEYXRhPgogICAgIDxBdHRyaWI6RXh0SWQ+ZDg4ZDIxNGUtOWFlYi00YWQ0LWI2ZGQtYjVhMTE5YWVkNmUwPC9BdHRyaWI6RXh0SWQ+CiAgICAgPEF0dHJpYjpGYklkPjUyNTI2NTkxNDE3OTU4MDwvQXR0cmliOkZiSWQ+CiAgICAgPEF0dHJpYjpUb3VjaFR5cGU+MjwvQXR0cmliOlRvdWNoVHlwZT4KICAgIDwvcmRmOmxpPgogICA8L3JkZjpTZXE+CiAgPC9BdHRyaWI6QWRzPgogPC9yZGY6RGVzY3JpcHRpb24+CgogPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycKICB4bWxuczpkYz0naHR0cDovL3B1cmwub3JnL2RjL2VsZW1lbnRzLzEuMS8nPgogIDxkYzp0aXRsZT4KICAgPHJkZjpBbHQ+CiAgICA8cmRmOmxpIHhtbDpsYW5nPSd4LWRlZmF1bHQnPkxvY2FsTmVlZHMgJmFtcDtKb2JzIC0gMTA8L3JkZjpsaT4KICAgPC9yZGY6QWx0PgogIDwvZGM6dGl0bGU+CiA8L3JkZjpEZXNjcmlwdGlvbj4KCiA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0nJwogIHhtbG5zOnBkZj0naHR0cDovL25zLmFkb2JlLmNvbS9wZGYvMS4zLyc+CiAgPHBkZjpBdXRob3I+UHJlZXRoYW0gcmFtIEF2YWxhPC9wZGY6QXV0aG9yPgogPC9yZGY6RGVzY3JpcHRpb24+CgogPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9JycKICB4bWxuczp4bXA9J2h0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC8nPgogIDx4bXA6Q3JlYXRvclRvb2w+Q2FudmEgKFJlbmRlcmVyKSBkb2M9REFIRmFJNDJFYXMgdXNlcj1VQUZIbzU5MF9MVSBicmFuZD1KZWV2YW4gUmVkZHk8L3htcDpDcmVhdG9yVG9vbD4KIDwvcmRmOkRlc2NyaXB0aW9uPgo8L3JkZjpSREY+CjwveDp4bXBtZXRhPgo8P3hwYWNrZXQgZW5kPSdyJz8+WkY3+QAAAE5lWElmTU0AKgAAAAgABAEaAAUAAAABAAAAPgEbAAUAAAABAAAARgEoAAMAAAABAAIAAAITAAMAAAABAAEAAAAAAAAAAAB4AAAAAQAAAHgAAAAByZF2EwAAI0FJREFUeJzt3Xl8FPX9P/DPzOx9Z3dzbO47IYQI4UY5FDxQOby1B62VVq3fb+vXtvpr1fqVeqDWVmtti7RaChUpXhSUinILcsmRkJBArs197ZG9d2dn5vsH/CiFQDKzn83uzr6fD/6APPjMvAN57cx85nMQHMchAEDEyFgXAIBIQJYAwAOyBAAekCUA8IAsAYAHZAkAPCBLAOABWQIAD8gSAHhAlgDAA7IEAB6QJQDwgCwBgAdkCQA8IEsA4AFZAgAPyBIAeECWAMADsgQAHpAlAPCALAGAB2QJADwgSwDgAVkCAA/IEgB4QJYAwAOyBAAekCUA8IAsAYAHZAkAPCBLAOABWQIAD8gSAHhAlgDAA7IEAB6QJQDwgCwBgAdkCQA8IEsA4AFZAgAPyBIAeECWAMADsgQAHpAlAPCALAGAB2QJADwgSwDgAVkCAA/IEgB4QJYAwAOyBAAekCUA8IAsAYAHZAkAPCBLAOABWQIAD8gSAHhAlgDAA7IEAB6QJQDwgCwBgAdkCQA8IEsA4AFZAgAPyBIAeECWAMADsgQAHpAlAPCALAGAB2QJADwgSwDgAVkCAA/IEgB4QJYAwAOyBAAekCUA8IAsAYAHZAkAPCBLAOABWQIAj/8Dby64yJO0J5oAAAAASUVORK5CYII=';

const DEFAULT_MEDICINES = [
  { name: 'NASH sulph', timing: 'morning medicine' },
  { name: 'BOGER phos', timing: 'evening medicine' },
  { name: 'KENT sulph', timing: 'ems medicine' },
  { name: 'SAC LAC', timing: 'drops' },
];

const DOCTOR_BRANCH_MAP = {
  'Dr. Prashanth K Vaidya': ['KPHB', 'Chandnagar', 'Nallagandla'],
  'Dr. CH. Rama Krishna': ['Dilshuknagar', 'Nallagandla'],
  'Dr. Jobedah Parveez': ['Nallagandla', 'KPHB'],
  'Dr. Padma Priya': ['Nallagandla', 'Chandnagar']
};

const DOCTOR_SCHEDULES = {
  'Dr. Prashanth K Vaidya': {
    branches: ['KPHB', 'Chandnagar', 'Nallagandla'],
    timings: [
      { branch: 'KPHB', dayOfWeek: [1, 3, 5, 6], intervals: [['12:30', '14:00'], ['17:00', '19:00']] }, // Mon, Wed, Fri, Sat
      { branch: 'Chandnagar', dayOfWeek: [1, 3, 5, 6], intervals: [['10:00', '12:00'], ['20:00', '22:30']] }, // Mon, Wed, Fri, Sat
      { branch: 'Chandnagar', dayOfWeek: [0], intervals: [['11:00', '13:00']] }, // Sun
      { branch: 'Nallagandla', dayOfWeek: [4], intervals: [['11:00', '14:00'], ['18:00', '22:00']] }, // Thu
      { branch: 'Nallagandla', dayOfWeek: [0], intervals: [['18:00', '23:00']] } // Sun
    ]
  },
  'Dr. CH. Rama Krishna': {
    branches: ['Dilshuknagar', 'Nallagandla'],
    timings: [
      { branch: 'Dilshuknagar', dayOfWeek: [0, 1, 2, 3, 4], intervals: [['10:00', '14:00'], ['17:00', '20:00']] }, // Sun - Thu
      { branch: 'Nallagandla', dayOfWeek: [5, 6], intervals: [['10:00', '20:00']] } // Fri, Sat
    ]
  },
  'Dr. Jobedah Parveez': {
    branches: ['Nallagandla', 'KPHB'],
    timings: [
      { branch: 'Nallagandla', dayOfWeek: [1], intervals: [['11:00', '13:00'], ['18:00', '19:30']] }, // Mon
      { branch: 'KPHB', dayOfWeek: [2, 3, 5], intervals: [['12:30', '14:00']] }, // Tue, Wed, Fri
      { branch: 'KPHB', dayOfWeek: [6], intervals: [['12:30', '14:00'], ['17:00', '19:00']] } // Sat
    ]
  },
  'Dr. Padma Priya': {
    branches: ['Nallagandla', 'Chandnagar'],
    timings: [
      { branch: 'Nallagandla', dayOfWeek: [2, 3], intervals: [['10:00', '20:00']] }, // Tue, Wed
      { branch: 'Nallagandla', dayOfWeek: [0], intervals: [['10:00', '17:00']] }, // Sun
      { branch: 'Chandnagar', dayOfWeek: [1, 5], intervals: [['12:00', '20:00']] }, // Mon, Fri
      { branch: 'Chandnagar', dayOfWeek: [0], intervals: [['17:30', '20:00']] }, // Sun
      { branch: 'Chandnagar', dayOfWeek: [4], intervals: [['10:00', '20:00']] } // Thu
    ]
  }
};

const getDoctorSchedulesAndTimings = (doctorName, doctorObj) => {
  if (doctorObj && doctorObj.timings && Array.isArray(doctorObj.timings) && doctorObj.timings.length > 0) {
    return doctorObj.timings;
  }
  if (!doctorName) return [];
  const cleanName = doctorName.toLowerCase().replace('dr. ', '').replace('dr ', '').trim();
  for (const [key, value] of Object.entries(DOCTOR_SCHEDULES)) {
    if (key.toLowerCase().replace('dr. ', '').replace('dr ', '').trim() === cleanName) {
      return value.timings;
    }
  }
  const defaultBranches = ['KPHB', 'Chandnagar', 'Nallagandla', 'Dilshuknagar'];
  return defaultBranches.map(brName => ({
    branch: brName,
    dayOfWeek: [0, 1, 2, 3, 4, 5, 6],
    intervals: [['10:00', '14:00'], ['17:00', '20:00']]
  }));
};

const generateSlotsForSelected = (doctorName, doctorObj, branchName, dateString) => {
  if (!doctorName || !branchName || !dateString) return [];
  const dateParts = dateString.split('-');
  if (dateParts.length !== 3) return [];
  const date = new Date(parseInt(dateParts[0], 10), parseInt(dateParts[1], 10) - 1, parseInt(dateParts[2], 10));
  const day = date.getDay();
  const timings = getDoctorSchedulesAndTimings(doctorName, doctorObj);

  const dayTimings = [];
  (timings || []).forEach(t => {
    if (t.branch.toUpperCase() !== branchName.toUpperCase()) return;
    if (t.daySchedule) {
      const ivs = t.daySchedule[day] || t.daySchedule[String(day)] || [];
      if (ivs.length > 0) {
        dayTimings.push({ intervals: ivs });
      }
    } else if (t.dayOfWeek && t.dayOfWeek.includes(day)) {
      dayTimings.push({ intervals: t.intervals || [] });
    }
  });

  if (dayTimings.length === 0) return [];
  const slots = [];
  dayTimings.forEach(t => {
    (t.intervals || []).forEach(iv => {
      const startStr = Array.isArray(iv) ? iv[0] : (iv ? iv.start : '');
      const endStr = Array.isArray(iv) ? iv[1] : (iv ? iv.end : '');
      if (!startStr || !endStr) return;
      const [startHour, startMin] = startStr.split(':').map(Number);
      const [endHour, endMin] = endStr.split(':').map(Number);
      let currentHour = startHour;
      let currentMin = startMin;
      while (currentHour < endHour || (currentHour === endHour && currentMin < endMin)) {
        const period = currentHour >= 12 ? 'PM' : 'AM';
        const displayHour = currentHour > 12 ? currentHour - 12 : (currentHour === 0 ? 12 : currentHour);
        const formattedTime = `${displayHour.toString().padStart(2, '0')}:${currentMin.toString().padStart(2, '0')} ${period}`;
        slots.push(formattedTime);
        currentMin += 15;
        if (currentMin >= 60) {
          currentHour += Math.floor(currentMin / 60);
          currentMin = currentMin % 60;
        }
      }
    });
  });
  return slots;
};

const getDoctorBranches = (doctorName) => {
  if (!doctorName) return [];
  const cleanName = doctorName.toLowerCase().replace('dr. ', '').trim();
  for (const [key, value] of Object.entries(DOCTOR_BRANCH_MAP)) {
    if (key.toLowerCase().replace('dr. ', '').trim() === cleanName) {
      return value;
    }
  }
  return ['KPHB', 'Chandnagar', 'Nallagandla', 'Dilshuknagar']; // Default fallback if not matched
};

const parseTimeStr = (timeStr) => {
  if (!timeStr || timeStr === 'N/A') return 9999;
  const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!match) return 9999;
  let hours = parseInt(match[1], 10);
  const mins = parseInt(match[2], 10);
  const ampm = match[3].toUpperCase();
  if (ampm === 'PM' && hours < 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;
  return hours * 60 + mins;
};

const CustomSelect = ({ value, onChange, options, disabled, placeholder }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} style={{ position: 'relative', flex: 1, height: '100%' }}>
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          height: '100%', cursor: disabled ? 'not-allowed' : 'pointer',
          padding: '0 0 0 10px', fontSize: '0.85rem', color: disabled ? '#94a3b8' : 'var(--text-main)',
          userSelect: 'none'
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {value ? options.find(o => o.value === value)?.label || value : placeholder}
        </span>
        <ChevronDown size={14} color="var(--text-muted)" style={{ transition: 'transform 0.2s', transform: isOpen ? 'rotate(180deg)' : 'none', flexShrink: 0 }} />
      </div>

      {isOpen && !disabled && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0,
          backgroundColor: '#fff', borderRadius: '12px', border: '1px solid var(--border-color)',
          boxShadow: '0 10px 25px rgba(0,0,0,0.1)', zIndex: 100, maxHeight: '200px', overflowY: 'auto',
          padding: '6px'
        }}>
          {options.map((opt, i) => (
            <div
              key={i}
              onClick={() => { onChange(opt.value); setIsOpen(false); }}
              style={{
                padding: '8px 12px', borderRadius: '8px', cursor: 'pointer',
                fontSize: '0.85rem', color: 'var(--text-main)',
                backgroundColor: value === opt.value ? 'rgba(14, 165, 233, 0.1)' : 'transparent',
                transition: 'background-color 0.2s',
                fontWeight: value === opt.value ? '600' : '400'
              }}
              onMouseEnter={(e) => { if (value !== opt.value) e.currentTarget.style.backgroundColor = '#f8fafc' }}
              onMouseLeave={(e) => { if (value !== opt.value) e.currentTarget.style.backgroundColor = 'transparent' }}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const ReceptionDashboard = () => {
  const { userData } = useAuth();

  const normalizeBranch = (branch) => {
    if (!branch) return '';
    const str = branch.toLowerCase().trim();
    if (str.includes('kphb')) return 'kphb';
    if (str.includes('chnr') || str.includes('chandanagar') || str.includes('chandnagar')) return 'chandnagar';
    if (str.includes('dsnr') || str.includes('dilsukhnagar') || str.includes('dilshuknagar')) return 'dilshuknagar';
    if (str.includes('nallagandla')) return 'nallagandla';
    return str.replace(/\s*branch\s*/i, '').trim();
  };

  const matchBranch = (item) => {
    if (!userData) return false;
    if (userData.role === 'admin' || userData.role === 'superadmin') return true;

    const uBranchId = userData.branchId || '';
    const uBranchName = userData.branchName || '';

    if (uBranchId || uBranchName) {
      if (!item) return false;
      const iBranchId = item.branchId || item.raw?.branchId || '';
      const iBranchName = item.branchName || item.raw?.branchName || '';

      const normVal = normalizeBranch(iBranchId);
      const normName = normalizeBranch(iBranchName);
      const normUserId = normalizeBranch(uBranchId);
      const normUserName = normalizeBranch(uBranchName);

      if (normUserId && (normVal === normUserId || normName === normUserId)) return true;
      if (normUserName && (normVal === normUserName || normName === normUserName)) return true;

      if (iBranchId && (iBranchId === uBranchId || iBranchId === uBranchName)) return true;
      if (iBranchName && (iBranchName === uBranchName || iBranchName === uBranchId)) return true;

      return false;
    }
    return false;
  };

  const getBranchNamesList = (branchId, branchName) => {
    const branchVariations = new Set();
    const checkAndAdd = (val) => {
      if (!val) return;
      const lower = val.toLowerCase().trim();
      branchVariations.add(val);
      branchVariations.add(lower);
      branchVariations.add(val.toUpperCase());
      if (lower.includes('kphb')) {
        branchVariations.add('KPHB');
        branchVariations.add('KPHB Branch');
        branchVariations.add('Kphb');
        branchVariations.add('kphb');
      } else if (lower.includes('chnr') || lower.includes('chandanagar') || lower.includes('chandnagar')) {
        branchVariations.add('Chandnagar');
        branchVariations.add('Chandnagar Branch');
        branchVariations.add('Chandanagar');
        branchVariations.add('Chandnagar');
        branchVariations.add('CHANDNAGAR');
      } else if (lower.includes('dsnr') || lower.includes('dilsukhnagar') || lower.includes('dilshuknagar')) {
        branchVariations.add('Dilshuknagar');
        branchVariations.add('Dilshuknagar Branch');
        branchVariations.add('Dilsukhnagar');
      } else if (lower.includes('nallagandla')) {
        branchVariations.add('Nallagandla');
        branchVariations.add('Nallagandla Branch');
      }
    };
    checkAndAdd(branchId);
    checkAndAdd(branchName);
    return Array.from(branchVariations);
  };

  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard, patients, register, requests, billing, followups
  const [draggedItem, setDraggedItem] = useState(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [patients, setPatients] = useState([]);
  const [patientsCurrentPage, setPatientsCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patientsList, setPatientsList] = useState([]);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [patientsPerPage, setPatientsPerPage] = useState(25);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const pageCursors = useRef({ 1: null });

  // Lightbox States
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const [lightboxImages, setLightboxImages] = useState([]);

  useEffect(() => {
    setPatientsCurrentPage(1);
  }, [searchQuery]);

  // Date/Status Filter States for Dashboard
  const getTodayString = () => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };
  const [dateFilter, setDateFilter] = useState('today');
  const [customDate, setCustomDate] = useState(getTodayString());
  const [statusFilter, setStatusFilter] = useState('upcoming');

  // Reschedule Modal States
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [rescheduleItem, setRescheduleItem] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleBranch, setRescheduleBranch] = useState('');
  const [rescheduleDoctor, setRescheduleDoctor] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [rescheduling, setRescheduling] = useState(false);

  // Patient File Modal States
  const [selectedPatientFile, setSelectedPatientFile] = useState(null);
  const [showPatientFileModal, setShowPatientFileModal] = useState(false);
  const [patientFileHistory, setPatientFileHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [updatingFile, setUpdatingFile] = useState(false);
  const [editedComplaint, setEditedComplaint] = useState('');

  const normalizeDateToYYYYMMDD = (dateStr) => {
    if (!dateStr) return '';

    // If it's a Firestore timestamp
    if (dateStr.seconds) {
      const d = new Date(dateStr.seconds * 1000);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    if (typeof dateStr !== 'string') {
      try {
        const d = new Date(dateStr);
        if (!isNaN(d.getTime())) {
          const y = d.getFullYear();
          const m = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          return `${y}-${m}-${day}`;
        }
      } catch (e) { }
      return '';
    }

    if (dateStr.includes('T')) {
      return dateStr.split('T')[0];
    }
    if (dateStr.includes('/')) {
      const parts = dateStr.split('/');
      if (parts.length === 3) {
        if (parts[2].length === 4) {
          // DD/MM/YYYY -> YYYY-MM-DD
          return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
      }
    }
    if (dateStr.includes('-')) {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          return dateStr; // already YYYY-MM-DD
        } else {
          // DD-MM-YYYY -> YYYY-MM-DD
          return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
      }
    }
    try {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      }
    } catch (e) { }
    return dateStr;
  };

  const getMonthOptionsWeb = () => {
    const options = [];
    const today = new Date();
    // 6 months back, current, 6 months forward
    for (let i = -6; i <= 6; i++) {
      const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const year = d.getFullYear();
      const monthNum = String(d.getMonth() + 1).padStart(2, '0');
      const label = d.toLocaleString('default', { month: 'long', year: 'numeric' });
      options.push({ value: `${year}-${monthNum}`, label });
    }
    return options;
  };

  // Registration Form State
  const [patientForm, setPatientForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    source: 'Instagram',
    modeOfConsultation: 'In-Clinic',
    subject: '',
    doctor: '',
    branch: '',
    appointmentDate: '',
    appointmentTime: '10:00 AM'
  });

  const [availableSlots, setAvailableSlots] = useState([]);
  const [fetchingSlots, setFetchingSlots] = useState(false);
  const [showBookingSuccess, setShowBookingSuccess] = useState(false);
  const [bookedPatientInfo, setBookedPatientInfo] = useState(null);

  useEffect(() => {
    const fetchAvailableSlots = async () => {
      if (!patientForm.doctor || !patientForm.branch || !patientForm.appointmentDate) {
        setAvailableSlots([]);
        return;
      }
      setFetchingSlots(true);
      try {
        const dateString = patientForm.appointmentDate;

        const docObj = doctors.find(d => d.name === patientForm.doctor);
        const doctorId = docObj?.id || patientForm.doctor;

        const q = query(
          collection(db, 'appointments'),
          where('doctorId', '==', doctorId),
          where('branchName', '==', patientForm.branch),
          where('dateString', '==', dateString)
        );

        const snapshot = await getDocs(q);
        const bookings = snapshot.docs.map(doc => doc.data());

        const counts = {};
        bookings.forEach(b => {
          counts[b.timeSlot] = (counts[b.timeSlot] || 0) + 1;
        });

        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        const todayString = `${year}-${month}-${day}`;

        const isSelectedDateToday = dateString === todayString;

        const parseTimeToMinutes = (timeStr) => {
          const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
          if (!match) return 0;
          let hours = parseInt(match[1], 10);
          const minutes = parseInt(match[2], 10);
          const ampm = match[3].toUpperCase();
          if (ampm === 'PM' && hours < 12) hours += 12;
          if (ampm === 'AM' && hours === 12) hours = 0;
          return hours * 60 + minutes;
        };

        const currentMinutes = today.getHours() * 60 + today.getMinutes();

        const generatedList = generateSlotsForSelected(patientForm.doctor, docObj, patientForm.branch, patientForm.appointmentDate);
        const slotsWithAvailability = generatedList.map(time => {
          const booked = counts[time] || 0;
          const sessionsLeft = 3 - booked;
          const isPastSlot = isSelectedDateToday && parseTimeToMinutes(time) <= currentMinutes;
          return {
            time,
            bookedCount: booked,
            sessionsLeft: sessionsLeft > 0 ? sessionsLeft : 0,
            isAvailable: booked < 3 && !isPastSlot
          };
        });

        setAvailableSlots(slotsWithAvailability);
      } catch (error) {
        console.error("Error fetching slots:", error);
      } finally {
        setFetchingSlots(false);
      }
    };
    fetchAvailableSlots();
  }, [patientForm.doctor, patientForm.branch, patientForm.appointmentDate, doctors]);

  // Global Patient Search for Web
  const [globalSearchText, setGlobalSearchText] = useState('');
  const [globalSearchResults, setGlobalSearchResults] = useState([]);
  const [isSearchingGlobal, setIsSearchingGlobal] = useState(false);

  const handleSearchPatient = async (e) => {
    const text = e.target.value;
    setGlobalSearchText(text);
    if (!text || text.trim().length < 3) {
      setGlobalSearchResults([]);
      return;
    }
    setIsSearchingGlobal(true);
    try {
      const results = [];
      if (/^\d+$/.test(text)) {
        const q1 = query(collection(db, 'patients'), where('phone', '>=', text), where('phone', '<=', text + '\uf8ff'), limit(10));
        const snap1 = await getDocs(q1);
        snap1.forEach(doc => results.push({ id: doc.id, ...doc.data() }));
      } else {
        const textLower = text.toLowerCase();
        const textUpper = text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
        const textAllUpper = text.toUpperCase();

        const q1 = query(collection(db, 'patients'), where('fullName', '>=', textUpper), where('fullName', '<=', textUpper + '\uf8ff'), limit(10));
        const snap1 = await getDocs(q1);
        snap1.forEach(doc => results.push({ id: doc.id, ...doc.data() }));

        if (results.length === 0) {
          const q2 = query(collection(db, 'patients'), where('fullName', '>=', textLower), where('fullName', '<=', textLower + '\uf8ff'), limit(5));
          const snap2 = await getDocs(q2);
          snap2.forEach(doc => results.push({ id: doc.id, ...doc.data() }));
        }
        if (results.length === 0) {
          const q3 = query(collection(db, 'patients'), where('fullName', '>=', textAllUpper), where('fullName', '<=', textAllUpper + '\uf8ff'), limit(5));
          const snap3 = await getDocs(q3);
          snap3.forEach(doc => results.push({ id: doc.id, ...doc.data() }));
        }
      }
      const uniqueResults = [];
      const phones = new Set();
      results.forEach(r => {
        if (!phones.has(r.phone)) {
          phones.add(r.phone);
          uniqueResults.push(r);
        }
      });
      setGlobalSearchResults(uniqueResults);
    } catch (err) {
      console.log('Search error', err);
    } finally {
      setIsSearchingGlobal(false);
    }
  };

  // Medicine Requests States
  const [medRequests, setMedRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [editorData, setEditorData] = useState({
    patientName: '',
    age: '',
    gender: 'Mr.',
    subject: '',
    duration: '3',
    amountPaid: '',
    medicines: [...DEFAULT_MEDICINES],
    additionalNote: '',
    formDate: new Date().toLocaleDateString('en-GB')
  });

  // Billing States
  const [bills, setBills] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [revenueDoctorFilter, setRevenueDoctorFilter] = useState('all');
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [customFeeAmount, setCustomFeeAmount] = useState('');
  const [onlinePaymentTab, setOnlinePaymentTab] = useState('counter'); // counter or app
  const [paymentDetails, setPaymentDetails] = useState({
    method: 'cash', // cash, upi, split
    cashAmount: '',
    upiAmount: ''
  });

  useEffect(() => {
    if (selectedBill) {
      const amt = selectedBill.paymentAmount || selectedBill.requestedAmount || selectedBill.amountRequested || selectedBill.consultationFee || 600;
      setCustomFeeAmount(amt);
      setOnlinePaymentTab('counter');
    } else {
      setCustomFeeAmount('');
      setOnlinePaymentTab('counter');
    }
  }, [selectedBill]);
  const [razorpayQrCode, setRazorpayQrCode] = useState(null);
  const [loadingQr, setLoadingQr] = useState(false);
  const [processingRzp, setProcessingRzp] = useState(false);
  const pollingRef = useRef(null);

  // Follow-ups state
  const [followups, setFollowups] = useState([]);
  const [followupDateFilter, setFollowupDateFilter] = useState('all'); // all, today, tomorrow, custom, last_month, etc.
  const [followupCustomDate, setFollowupCustomDate] = useState('');
  const [selectedMonthWeb, setSelectedMonthWeb] = useState('');
  const [targetsSet, setTargetsSet] = useState(true);
  const [loadingTargets, setLoadingTargets] = useState(true);

  useEffect(() => {
    fetchData();
    return () => {
      cleanActiveListeners();
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [userData]);

  useEffect(() => {
    if (userData?.branchId) {
      setPatientForm(prev => ({ ...prev, branch: userData.branchId }));
    }
  }, [userData]);

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Trigger paginated page load when debounced search or per-page limit changes
  useEffect(() => {
    pageCursors.current = { 1: null };
    loadPatientsPage(1);
  }, [debouncedSearch, patientsPerPage, userData]);

  // Lightbox keyboard controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (lightboxIndex < 0 || lightboxImages.length === 0) return;
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev + 1) % lightboxImages.length);
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) => (prev - 1 + lightboxImages.length) % lightboxImages.length);
      } else if (e.key === 'Escape') {
        setLightboxIndex(-1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, lightboxImages]);

  // Dynamic dashboard queue listener reacting to dateFilter, customDate
  useEffect(() => {
    if (!userData) return;

    const isRestricted = userData.role !== 'admin' && userData.role !== 'superadmin' && userData.branchId;
    const localToday = new Date();
    const yyyy = localToday.getFullYear();
    const mm = String(localToday.getMonth() + 1).padStart(2, '0');
    const dd = String(localToday.getDate()).padStart(2, '0');
    const todayStrDDMMYYYY = `${dd}/${mm}/${yyyy}`;

    let targetDateDDMMYYYY = todayStrDDMMYYYY;

    if (dateFilter === 'tomorrow') {
      const tomObj = new Date(localToday.getTime() + 24 * 60 * 60 * 1000);
      const tomYYYY = tomObj.getFullYear();
      const tomMM = String(tomObj.getMonth() + 1).padStart(2, '0');
      const tomDD = String(tomObj.getDate()).padStart(2, '0');
      targetDateDDMMYYYY = `${tomDD}/${tomMM}/${tomYYYY}`;
    } else if (dateFilter === 'custom' && customDate) {
      const parts = customDate.split('-');
      if (parts.length === 3) {
        targetDateDDMMYYYY = `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
    }

    const branchNames = getBranchNamesList(userData.branchId, userData.branchName);
    const activePts = { dateQuery: [], activeQuery: [] };

    const updateMergedList = (sourceKey, list) => {
      activePts[sourceKey] = list;
      const merged = {};
      activePts.dateQuery.forEach(item => { merged[item.id] = item; });
      activePts.activeQuery.forEach(item => { merged[item.id] = item; });
      setPatients(Object.values(merged));
    };

    let unsubDate;
    let unsubActive;

    if (dateFilter === 'upcoming') {
      let q;
      if (isRestricted) {
        q = query(
          collection(db, 'patients'),
          where('branchId', 'in', branchNames),
          where('status', 'in', ['waiting', 'in-consultation'])
        );
      } else {
        q = query(
          collection(db, 'patients'),
          where('status', 'in', ['waiting', 'in-consultation'])
        );
      }
      unsubActive = onSnapshot(q, (snapshot) => {
        const list = [];
        snapshot.forEach(docSnap => list.push({ id: docSnap.id, ...docSnap.data() }));
        activePts.dateQuery = [];
        activePts.activeQuery = list;
        setPatients(list);
      });
    } else {
      let qDate;
      if (isRestricted) {
        qDate = query(
          collection(db, 'patients'),
          where('branchId', 'in', branchNames),
          where('appointmentDate', '==', targetDateDDMMYYYY)
        );
      } else {
        qDate = query(
          collection(db, 'patients'),
          where('appointmentDate', '==', targetDateDDMMYYYY)
        );
      }
      unsubDate = onSnapshot(qDate, (snapshot) => {
        const list = [];
        snapshot.forEach(docSnap => list.push({ id: docSnap.id, ...docSnap.data() }));
        updateMergedList('dateQuery', list);
      });

      let qActive;
      if (isRestricted) {
        qActive = query(
          collection(db, 'patients'),
          where('branchId', 'in', branchNames),
          where('status', 'in', ['waiting', 'in-consultation'])
        );
      } else {
        qActive = query(
          collection(db, 'patients'),
          where('status', 'in', ['waiting', 'in-consultation'])
        );
      }
      unsubActive = onSnapshot(qActive, (snapshot) => {
        const list = [];
        snapshot.forEach(docSnap => list.push({ id: docSnap.id, ...docSnap.data() }));
        updateMergedList('activeQuery', list);
      });
    }

    return () => {
      if (unsubDate) unsubDate();
      if (unsubActive) unsubActive();
    };
  }, [userData, dateFilter, customDate]);

  const loadPatientsPage = async (pageNumber) => {
    if (!userData) return;
    setPatientsLoading(true);
    try {
      const isRestricted = userData.role !== 'admin' && userData.role !== 'superadmin' && userData.branchId;
      let items = [];
      let hasMore = false;
      const queryLimit = patientsPerPage + 1;

      if (debouncedSearch.trim()) {
        const qLower = debouncedSearch.toLowerCase().trim();
        const patientsRef = collection(db, 'patients');
        let q;

        const isPhone = /^\d+$/.test(qLower);
        const isRegId = qLower.startsWith('wk-');

        let rawMatches = [];

        const branchNames = getBranchNamesList(userData.branchId, userData.branchName);
        if (isRegId) {
          q = query(patientsRef, where('registrationId', '==', debouncedSearch.trim()));
          const snapshot = await getDocs(q);
          snapshot.forEach(docSnap => rawMatches.push({ id: docSnap.id, ...docSnap.data() }));
        } else if (isPhone) {
          const cleanPhone = qLower.slice(-10);
          q = query(patientsRef, where('phone', '==', cleanPhone));
          const snapshot = await getDocs(q);
          snapshot.forEach(docSnap => rawMatches.push({ id: docSnap.id, ...docSnap.data() }));
        } else {
          const searchName = debouncedSearch.trim();
          const searchNameCap = searchName.charAt(0).toUpperCase() + searchName.slice(1);
          const searchNameLower = searchName.toLowerCase();

          const q1 = query(
            patientsRef,
            where('fullName', '>=', searchNameCap),
            where('fullName', '<=', searchNameCap + '\uf8ff'),
            limit(50)
          );
          const q2 = query(
            patientsRef,
            where('fullName', '>=', searchNameLower),
            where('fullName', '<=', searchNameLower + '\uf8ff'),
            limit(50)
          );

          const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
          const seen = new Set();

          snap1.forEach(docSnap => {
            seen.add(docSnap.id);
            rawMatches.push({ id: docSnap.id, ...docSnap.data() });
          });
          snap2.forEach(docSnap => {
            if (!seen.has(docSnap.id)) {
              rawMatches.push({ id: docSnap.id, ...docSnap.data() });
            }
          });
        }

        // Filter by branch match client-side if restricted
        // MODIFICATION: Do NOT filter globally searched patients by branch.
        const filteredMatches = rawMatches;

        // Sort by createdAt descending
        filteredMatches.sort((a, b) => {
          const timeA = a.createdAt?.toDate ? a.createdAt.toDate() : (a.createdAt ? new Date(a.createdAt) : 0);
          const timeB = b.createdAt?.toDate ? b.createdAt.toDate() : (b.createdAt ? new Date(b.createdAt) : 0);
          return timeB - timeA;
        });

        const start = (pageNumber - 1) * patientsPerPage;
        items = filteredMatches.slice(start, start + patientsPerPage);
        hasMore = filteredMatches.length > start + patientsPerPage;

        setPatientsList(items);
        setHasNextPage(hasMore);
        setPatientsCurrentPage(pageNumber);

      } else {
        // Paginated cursor mode
        const patientsRef = collection(db, 'patients');
        let q;

        try {
          const branchNames = getBranchNamesList(userData.branchId, userData.branchName);
          if (isRestricted) {
            q = query(
              patientsRef,
              where('branchId', 'in', branchNames),
              orderBy('createdAt', 'desc'),
              limit(queryLimit)
            );
          } else {
            q = query(
              patientsRef,
              orderBy('createdAt', 'desc'),
              limit(queryLimit)
            );
          }

          if (pageNumber > 1 && pageCursors.current[pageNumber]) {
            q = query(q, startAfter(pageCursors.current[pageNumber]));
          }

          const snapshot = await getDocs(q);
          const fetchedDocs = snapshot.docs;

          if (fetchedDocs.length > patientsPerPage) {
            hasMore = true;
            pageCursors.current[pageNumber + 1] = fetchedDocs[patientsPerPage - 1];
            items = fetchedDocs.slice(0, patientsPerPage).map(d => ({ id: d.id, ...d.data() }));
          } else {
            hasMore = false;
            items = fetchedDocs.map(d => ({ id: d.id, ...d.data() }));
          }

          setPatientsList(items);
          setHasNextPage(hasMore);
          setPatientsCurrentPage(pageNumber);

        } catch (err) {
          if (err.code === 'failed-precondition' || err.message.includes('index')) {
            console.warn("Firestore index missing, falling back to index-free query. Link to create index:", err.message);

            const branchNames = getBranchNamesList(userData.branchId, userData.branchName);
            let fallbackQuery;
            if (isRestricted) {
              fallbackQuery = query(
                patientsRef,
                where('branchId', 'in', branchNames),
                limit(queryLimit)
              );
            } else {
              fallbackQuery = query(
                patientsRef,
                limit(queryLimit)
              );
            }

            if (pageNumber > 1 && pageCursors.current[pageNumber]) {
              fallbackQuery = query(fallbackQuery, startAfter(pageCursors.current[pageNumber]));
            }

            const snapshot = await getDocs(fallbackQuery);
            const fetchedDocs = snapshot.docs;

            if (fetchedDocs.length > patientsPerPage) {
              hasMore = true;
              pageCursors.current[pageNumber + 1] = fetchedDocs[patientsPerPage - 1];
              items = fetchedDocs.slice(0, patientsPerPage).map(d => ({ id: d.id, ...d.data() }));
            } else {
              hasMore = false;
              items = fetchedDocs.map(d => ({ id: d.id, ...d.data() }));
            }

            // Client-side sort best effort
            items.sort((a, b) => {
              const timeA = a.createdAt?.toDate ? a.createdAt.toDate() : (a.createdAt ? new Date(a.createdAt) : 0);
              const timeB = b.createdAt?.toDate ? b.createdAt.toDate() : (b.createdAt ? new Date(b.createdAt) : 0);
              return timeB - timeA;
            });

            setPatientsList(items);
            setHasNextPage(hasMore);
            setPatientsCurrentPage(pageNumber);
          } else {
            throw err;
          }
        }
      }
    } catch (error) {
      console.error("Error loading patients page:", error);
    } finally {
      setPatientsLoading(false);
    }
  };

  useEffect(() => {
    if (userData?.branchId) {
      checkTargetsForCurrentMonth(userData.branchId);
    } else {
      setTargetsSet(true);
      setLoadingTargets(false);
    }
  }, [userData?.branchId]);

  const checkTargetsForCurrentMonth = async (branchId) => {
    try {
      const today = new Date();
      const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

      const targetsRef = collection(db, 'monthly_targets');
      const q = query(targetsRef, where('month', '==', monthKey), where('branchId', '==', branchId));
      const snapshot = await getDocs(q);

      setTargetsSet(!snapshot.empty);
    } catch (error) {
      console.error('Error checking targets:', error);
      setTargetsSet(false);
    } finally {
      setLoadingTargets(false);
    }
  };

  const handleSidebarTabClick = (tabName) => {
    if (tabName === 'register' && !targetsSet && !loadingTargets) {
      alert('Please contact HR to set monthly targets before booking appointments.');
      return;
    }
    setActiveTab(tabName);
    setSelectedRequest(null);
  };

  const fetchPatientFileHistory = async (phone, currentDocId) => {
    if (!phone) return;
    setLoadingHistory(true);
    try {
      const historyList = [];
      const cleanPhone = phone.replace(/\D/g, '').slice(-10);

      // 1. Query 'patients'
      const qPatients = query(
        collection(db, 'patients'),
        where('phone', '==', phone),
        where('status', '==', 'completed')
      );
      const snapPatients = await getDocs(qPatients);
      snapPatients.forEach(docSnap => {
        if (docSnap.id !== currentDocId) {
          historyList.push({ id: docSnap.id, _collection: 'patients', ...docSnap.data() });
        }
      });

      // 2. Query 'appointments'
      const qAppts = query(
        collection(db, 'appointments'),
        where('phone', '==', phone),
        where('status', '==', 'completed')
      );
      const snapAppts = await getDocs(qAppts);
      snapAppts.forEach(docSnap => {
        if (docSnap.id !== currentDocId && !historyList.some(h => h.id === docSnap.id)) {
          historyList.push({ id: docSnap.id, _collection: 'appointments', ...docSnap.data() });
        }
      });

      // 3. Optional cleaned phone query
      if (cleanPhone && cleanPhone !== phone) {
        const qPatientsClean = query(
          collection(db, 'patients'),
          where('phone', '==', cleanPhone),
          where('status', '==', 'completed')
        );
        const snapPatientsClean = await getDocs(qPatientsClean);
        snapPatientsClean.forEach(docSnap => {
          if (docSnap.id !== currentDocId && !historyList.some(h => h.id === docSnap.id)) {
            historyList.push({ id: docSnap.id, _collection: 'patients', ...docSnap.data() });
          }
        });

        const qApptsClean = query(
          collection(db, 'appointments'),
          where('phone', '==', cleanPhone),
          where('status', '==', 'completed')
        );
        const snapApptsClean = await getDocs(qApptsClean);
        snapApptsClean.forEach(docSnap => {
          if (docSnap.id !== currentDocId && !historyList.some(h => h.id === docSnap.id)) {
            historyList.push({ id: docSnap.id, _collection: 'appointments', ...docSnap.data() });
          }
        });
      }

      historyList.sort((a, b) => {
        const timeA = a.completedAt?.toDate ? a.completedAt.toDate() : (a.completedAt ? new Date(a.completedAt) : (a.updatedAt ? new Date(a.updatedAt) : 0));
        const timeB = b.completedAt?.toDate ? b.completedAt.toDate() : (b.completedAt ? new Date(b.completedAt) : (b.updatedAt ? new Date(b.updatedAt) : 0));
        return timeB - timeA;
      });

      setPatientFileHistory(historyList);
    } catch (err) {
      console.error("Error fetching patient history on web:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const openPatientFile = (item) => {
    setSelectedPatientFile(item);
    setEditedComplaint(item.complaint || item.subject || '');
    setShowPatientFileModal(true);
    setPatientFileHistory([]);
    if (item.phone && item.phone !== 'N/A') {
      fetchPatientFileHistory(item.phone, item.id);
    }
  };

  const handleUpdateComplaint = async () => {
    if (!selectedPatientFile) return;
    setUpdatingFile(true);
    try {
      const coll = selectedPatientFile.source === 'appointments' ? 'appointments' : 'patients';
      const docRef = doc(db, coll, selectedPatientFile.id);

      const updateData = {
        updatedAt: serverTimestamp()
      };
      if (selectedPatientFile.source === 'appointments') {
        updateData.subject = editedComplaint;
      } else {
        updateData.complaint = editedComplaint;
      }

      await updateDoc(docRef, updateData);

      // Update selectedPatientFile local state
      setSelectedPatientFile(prev => ({
        ...prev,
        complaint: editedComplaint,
        subject: editedComplaint,
        raw: {
          ...prev.raw,
          ...(prev.source === 'appointments' ? { subject: editedComplaint } : { complaint: editedComplaint })
        }
      }));
      alert('Consultation subject updated successfully.');
    } catch (err) {
      console.error("Error updating complaint:", err);
      alert('Failed to update consultation subject.');
    } finally {
      setUpdatingFile(false);
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    if (!selectedPatientFile) return;
    setUpdatingFile(true);
    try {
      const coll = selectedPatientFile.source === 'appointments' ? 'appointments' : 'patients';
      const docRef = doc(db, coll, selectedPatientFile.id);

      const updateData = {
        status: newStatus,
        updatedAt: serverTimestamp()
      };
      if (newStatus === 'completed') {
        updateData.completedAt = serverTimestamp();
      }

      await updateDoc(docRef, updateData);

      // Update selectedPatientFile local state
      setSelectedPatientFile(prev => ({
        ...prev,
        status: newStatus,
        raw: {
          ...prev.raw,
          status: newStatus,
          ...(newStatus === 'completed' ? { completedAt: new Date().toISOString() } : {})
        }
      }));

      alert(`Status updated to ${newStatus.toUpperCase()}`);
    } catch (err) {
      console.error("Error updating status:", err);
      alert('Failed to update status.');
    } finally {
      setUpdatingFile(false);
    }
  };

  const handleUploadPrescription = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedPatientFile) return;

    setUpdatingFile(true);
    try {
      const storageRef = ref(storage, `prescriptions/${selectedPatientFile.id}_${Date.now()}.jpg`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(snapshot.ref);

      const patientRaw = selectedPatientFile.raw;
      const currentUrls = patientRaw?.prescriptionUrls || (patientRaw?.prescriptionUrl ? [patientRaw.prescriptionUrl] : []);
      const newUrls = [...currentUrls, downloadUrl];

      const coll = selectedPatientFile.source === 'appointments' ? 'appointments' : 'patients';
      const docRef = doc(db, coll, selectedPatientFile.id);

      await updateDoc(docRef, {
        prescriptionUrls: newUrls,
        prescriptionUrl: newUrls.length > 0 ? newUrls[0] : null,
        updatedAt: serverTimestamp()
      });

      setSelectedPatientFile(prev => ({
        ...prev,
        raw: {
          ...prev.raw,
          prescriptionUrls: newUrls,
          prescriptionUrl: newUrls.length > 0 ? newUrls[0] : null
        }
      }));

      alert('Prescription photo uploaded successfully.');
    } catch (err) {
      console.error("Error uploading prescription on web:", err);
      alert('Failed to upload prescription.');
    } finally {
      setUpdatingFile(false);
    }
  };

  const handleRemovePrescription = async (indexToRemove) => {
    if (!window.confirm("Are you sure you want to remove this prescription photo?")) return;
    if (!selectedPatientFile) return;

    setUpdatingFile(true);
    try {
      const patientRaw = selectedPatientFile.raw;
      const currentUrls = patientRaw?.prescriptionUrls || (patientRaw?.prescriptionUrl ? [patientRaw.prescriptionUrl] : []);
      const newUrls = currentUrls.filter((_, idx) => idx !== indexToRemove);

      const coll = selectedPatientFile.source === 'appointments' ? 'appointments' : 'patients';
      const docRef = doc(db, coll, selectedPatientFile.id);

      await updateDoc(docRef, {
        prescriptionUrls: newUrls,
        prescriptionUrl: newUrls.length > 0 ? newUrls[0] : null,
        updatedAt: serverTimestamp()
      });

      setSelectedPatientFile(prev => ({
        ...prev,
        raw: {
          ...prev.raw,
          prescriptionUrls: newUrls,
          prescriptionUrl: newUrls.length > 0 ? newUrls[0] : null
        }
      }));

      alert('Prescription photo removed.');
    } catch (err) {
      console.error("Error removing prescription photo:", err);
      alert('Failed to remove prescription photo.');
    } finally {
      setUpdatingFile(false);
    }
  };

  const activeListenersRef = useRef([]);

  const cleanActiveListeners = () => {
    if (activeListenersRef.current && activeListenersRef.current.length > 0) {
      activeListenersRef.current.forEach(unsub => {
        if (typeof unsub === 'function') unsub();
      });
      activeListenersRef.current = [];
    }
  };

  async function fetchData() {
    if (!userData) return;
    cleanActiveListeners();

    try {
      const isRestricted = userData.role !== 'admin' && userData.role !== 'superadmin' && userData.branchId;
      const branchNames = getBranchNamesList(userData.branchId, userData.branchName);

      let appointmentsQuery = collection(db, 'appointments');
      let medicineRequestsQuery = collection(db, 'medicine_requests');
      let followupsQuery = userData.branchId
        ? query(collection(db, 'patient_list'), where('branchId', 'in', branchNames))
        : collection(db, 'patient_list');
      let billsQuery = collection(db, 'patients');

      if (isRestricted) {
        appointmentsQuery = query(collection(db, 'appointments'), where('branchId', 'in', branchNames));
        medicineRequestsQuery = query(collection(db, 'medicine_requests'), where('branchId', 'in', branchNames));
        billsQuery = query(collection(db, 'patients'), where('branchId', 'in', branchNames), where('paymentStatus', '==', 'pending'));
      } else {
        billsQuery = query(collection(db, 'patients'), where('paymentStatus', '==', 'pending'));
      }

      // Doctors list
      const qDocs = query(collection(db, 'users'), where('role', '==', 'doctor'));
      const snapDocs = await getDocs(qDocs);
      const docsList = [];
      snapDocs.forEach(doc => docsList.push({ id: doc.id, ...doc.data() }));
      setDoctors(docsList);

      // Realtime listener for Medicine Requests
      const unsubMed = onSnapshot(medicineRequestsQuery, (snapshot) => {
        const reqs = [];
        snapshot.forEach(d => reqs.push({ id: d.id, ...d.data() }));
        reqs.sort((a, b) => (b.requestedAt?.seconds || 0) - (a.requestedAt?.seconds || 0));
        setMedRequests(reqs);
      });
      activeListenersRef.current.push(unsubMed);

      // Realtime listener for Patients/Appointments Billing
      const unsubBills = onSnapshot(billsQuery, (snapshot) => {
        const bls = [];
        snapshot.forEach(d => {
          const item = d.data();
          bls.push({ id: d.id, ...item });
        });
        setBills(bls);
      });
      activeListenersRef.current.push(unsubBills);

      // Realtime listener for Transactions (Revenue Tracking)
      let transactionsQuery = collection(db, 'transactions');
      if (isRestricted) {
        transactionsQuery = query(collection(db, 'transactions'), where('branchId', 'in', branchNames));
      }
      const unsubTransactions = onSnapshot(transactionsQuery, (snapshot) => {
        const txs = [];
        snapshot.forEach(d => txs.push({ id: d.id, ...d.data() }));
        txs.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
        setTransactions(txs);
      });
      activeListenersRef.current.push(unsubTransactions);

      // Realtime listener for Follow-ups
      const unsubFollow = onSnapshot(followupsQuery, (snapshot) => {
        const fls = [];
        snapshot.forEach(doc => {
          const item = doc.data();
          if (item.followUpDate) fls.push({ id: doc.id, ...item });
        });
        setFollowups(fls);
      });
      activeListenersRef.current.push(unsubFollow);

      // Realtime listener for Appointments
      const unsubAppts = onSnapshot(appointmentsQuery, (snapshot) => {
        const appts = [];
        snapshot.forEach(d => {
          const item = d.data();
          appts.push({ id: d.id, ...item });
        });
        appts.sort((a, b) => {
          const timeA = a.date ? new Date(a.date) : new Date(0);
          const timeB = b.date ? new Date(b.date) : new Date(0);
          return timeA - timeB;
        });
        setAppointments(appts);
      });
      activeListenersRef.current.push(unsubAppts);

    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    }
  }

  const handleLogout = () => {
    signOut(auth);
  };

  const handleWhatsAppContact = (item) => {
    const phone = item.phone;
    const name = item.fullName;
    if (!phone || phone === 'N/A') {
      alert("No phone number available for this patient.");
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    const message = `Hello ${name}, this is from SPH Clinic regarding your appointment.`;
    const url = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleOpenReschedule = (item) => {
    setRescheduleItem(item);
    setRescheduleDate(item.date || '');
    setRescheduleDoctor(item.doctor || '');

    // Get canonical/initial branch
    const initialBranch = item.raw?.branchId || item.raw?.branchName || '';
    setRescheduleBranch(initialBranch);
    setRescheduleTime(item.timeSlot || '');
    setShowRescheduleModal(true);
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!rescheduleItem) return;
    if (!rescheduleDate || !rescheduleDoctor || !rescheduleBranch || !rescheduleTime) {
      alert('Please fill out all fields.');
      return;
    }
    setRescheduling(true);
    try {
      const coll = rescheduleItem.source === 'appointments' ? 'appointments' : 'patients';
      const docRef = doc(db, coll, rescheduleItem.id);

      const formatToAppDate = (htmlDateStr) => {
        if (!htmlDateStr) return '';
        const parts = htmlDateStr.split('-');
        if (parts.length === 3) {
          return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        return htmlDateStr;
      };

      const dateSlash = formatToAppDate(rescheduleDate);
      const apptDateObj = rescheduleDate ? new Date(rescheduleDate) : new Date();
      const dateISO = apptDateObj.toISOString();

      const updateData = {
        branchId: rescheduleBranch,
        branchName: `${rescheduleBranch} Branch`,
        isRescheduled: true,
        lastRescheduledAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      if (rescheduleItem.source === 'appointments') {
        updateData.doctorName = rescheduleDoctor;
        const selectedDocObj = doctors.find(d => d.name === rescheduleDoctor);
        if (selectedDocObj) {
          updateData.doctorId = selectedDocObj.id;
          updateData.specialty = selectedDocObj.specialty || 'Homeopathic Physician';
          updateData.doctorImage = selectedDocObj.image || '';
        }
        updateData.date = dateISO;
        updateData.dateString = rescheduleDate;
        updateData.timeSlot = rescheduleTime;
      } else {
        updateData.doctor = rescheduleDoctor;
        updateData.appointmentDate = dateSlash;
        updateData.appointmentTime = rescheduleTime;
      }

      await updateDoc(docRef, updateData);
      alert('Appointment rescheduled successfully!');
      setShowRescheduleModal(false);
      setRescheduleItem(null);
      fetchData();
    } catch (err) {
      console.error("Reschedule error:", err);
      alert('Failed to reschedule appointment: ' + err.message);
    } finally {
      setRescheduling(false);
    }
  };

  const handleRegisterPatient = async (e) => {
    e.preventDefault();
    if (!patientForm.fullName || !patientForm.phone || !patientForm.doctor) {
      alert('Please fill out Name, Phone, and Doctor fields.');
      return;
    }

    try {
      // Helper to format YYYY-MM-DD HTML input date to mobile app DD/MM/YYYY
      const formatToAppDate = (htmlDateStr) => {
        if (!htmlDateStr) {
          const localDate = new Date();
          const d = String(localDate.getDate()).padStart(2, '0');
          const m = String(localDate.getMonth() + 1).padStart(2, '0');
          return `${d}/${m}/${localDate.getFullYear()}`;
        }
        const parts = htmlDateStr.split('-');
        if (parts.length === 3) {
          return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        return htmlDateStr;
      };

      const finalAppDate = formatToAppDate(patientForm.appointmentDate);

      const cleanPhone = patientForm.phone.replace(/\D/g, '').slice(-10);
      const branchForId = patientForm.branch || userData?.branchId || 'KPHB';
      const regId = await generateRegistrationId(branchForId);

      // Find the doctor object to get doctorId, specialty, image
      const selectedDocObj = doctors.find(d => d.name === patientForm.doctor);
      const doctorId = selectedDocObj ? selectedDocObj.id : '';
      const specialty = selectedDocObj?.specialty || 'Homeopathic Physician';
      const doctorImage = selectedDocObj?.image || '';

      // Determine correct dates for appointment synchronization
      const apptDateObj = patientForm.appointmentDate ? new Date(patientForm.appointmentDate) : new Date();
      const dateISO = apptDateObj.toISOString();
      const dateString = dateISO.split('T')[0]; // YYYY-MM-DD

      // 1. Create walk-in patient document
      const pDoc = await addDoc(collection(db, 'patients'), {
        fullName: patientForm.fullName,
        phone: cleanPhone,
        email: patientForm.email,
        age: '',
        gender: '',
        source: patientForm.source,
        modeOfConsultation: patientForm.modeOfConsultation || 'In-Clinic',
        complaint: patientForm.subject,
        doctor: patientForm.doctor,
        appointmentDate: finalAppDate, // DD/MM/YYYY
        appointmentTime: patientForm.appointmentTime,
        patientPhoto: '',
        branchId: patientForm.branch || userData?.branchId || 'KPHB',
        branchName: patientForm.branch
          ? `${patientForm.branch} Branch`
          : (userData?.branchName || `${userData?.branchId || 'KPHB'} Branch`),
        registeredBy: auth.currentUser?.displayName || auth.currentUser?.email || 'Reception',
        status: 'waiting',
        paymentStatus: 'pending',
        registrationId: regId,
        rewardPoints: 0,
        createdAt: serverTimestamp()
      });

      // 2. Create appointment record
      await addDoc(collection(db, 'appointments'), {
        patientId: pDoc.id,
        patientName: patientForm.fullName,
        phone: cleanPhone,
        email: patientForm.email,
        branchId: patientForm.branch || userData?.branchId || 'KPHB',
        branchName: patientForm.branch
          ? `${patientForm.branch} Branch`
          : (userData?.branchName || `${userData?.branchId || 'KPHB'} Branch`),
        doctorId: doctorId,
        doctorName: patientForm.doctor,
        specialty: specialty,
        doctorImage: doctorImage,
        date: dateISO,
        dateString: dateString, // YYYY-MM-DD
        timeSlot: patientForm.appointmentTime,
        subject: patientForm.subject,
        symptoms: patientForm.subject,
        status: 'confirmed',
        paymentStatus: 'pending',
        paymentId: 'WALKIN_PENDING',
        amountPaid: 0,
        createdAt: serverTimestamp(),
        bookedAt: serverTimestamp(),
        checkedInAt: serverTimestamp(),
        source: patientForm.source || 'Walk-in',
        modeOfConsultation: patientForm.modeOfConsultation || 'In-Clinic'
      });

      setBookedPatientInfo({
        name: patientForm.fullName,
        doctor: patientForm.doctor,
        branch: patientForm.branch || userData?.branchName || 'the clinic'
      });
      setShowBookingSuccess(true);

      setPatientForm({
        fullName: '',
        phone: '',
        email: '',
        source: 'Instagram',
        modeOfConsultation: 'In-Clinic',
        subject: '',
        doctor: '',
        branch: userData?.branchId || '',
        appointmentDate: '',
        appointmentTime: '10:00 AM'
      });
      fetchData();
    } catch (err) {
      alert('Error registering patient: ' + err.message);
    }
  };
  const handleCheckInAppointment = async (appt) => {
    if (!window.confirm(`Check-in patient ${appt.patientName} for consultation with ${appt.doctorName} today?`)) return;
    try {
      const localDate = new Date();
      const day = String(localDate.getDate()).padStart(2, '0');
      const month = String(localDate.getMonth() + 1).padStart(2, '0');
      const year = localDate.getFullYear();
      const todayStrDDMMYYYY = `${day}/${month}/${year}`;

      const cleanPhone = (appt.phone || '').replace(/\D/g, '').slice(-10);

      const pDocRef = await addDoc(collection(db, 'patients'), {
        fullName: appt.patientName,
        phone: cleanPhone,
        email: appt.email || '',
        gender: appt.gender || 'Mr.',
        doctor: appt.doctorName,
        appointmentDate: todayStrDDMMYYYY,
        appointmentTime: appt.timeSlot || '10:00 AM',
        status: 'waiting',
        paymentStatus: appt.paymentStatus || 'pending',
        registrationId: appt.regId || `WK-${day}${month}-${cleanPhone.slice(-4)}`,
        rewardPoints: 0,
        createdAt: serverTimestamp(),
        subject: appt.subject || appt.symptoms || 'Walk-in Consultation',
        branchId: appt.branchId || userData?.branchId || 'KPHB',
        branchName: appt.branchName || userData?.branchName || `${userData?.branchId || 'KPHB'} Branch`,
        modeOfConsultation: appt.modeOfConsultation || 'In-Clinic'
      });

      await updateDoc(doc(db, 'appointments', appt.id), {
        status: 'confirmed',
        checkedInAt: serverTimestamp(),
        patientId: pDocRef.id
      });

      alert("Patient checked-in successfully! Added to Doctor's waiting queue.");
      fetchData();
    } catch (err) {
      console.error('Error during check-in:', err);
      alert('Failed to check-in patient: ' + err.message);
    }
  };

  // Medicine request editor handlers
  const openRequestEditor = (req) => {
    setSelectedRequest(req);
    setEditorData({
      patientName: req.patientName || '',
      age: req.age || '',
      gender: req.gender || 'Mr.',
      subject: req.subject || '',
      duration: '3',
      amountPaid: '',
      medicines: req.medicines?.length > 0 ? req.medicines : [...DEFAULT_MEDICINES],
      additionalNote: '',
      formDate: new Date().toLocaleDateString('en-GB')
    });
  };

  const updateMedicineRow = (idx, field, value) => {
    const updated = [...editorData.medicines];
    updated[idx] = { ...updated[idx], [field]: value };
    setEditorData({ ...editorData, medicines: updated });
  };

  const sendMedicineForm = async () => {
    if (!editorData.patientName) return alert('Patient Name is required');
    try {
      // 1. Save to medicine_forms
      await addDoc(collection(db, 'medicine_forms'), {
        ...editorData,
        requestId: selectedRequest?.id || '',
        patientId: selectedRequest?.patientId || '',
        phone: selectedRequest?.phone || '',
        createdAt: serverTimestamp()
      });

      // 2. Mark request completed
      if (selectedRequest?.id) {
        await updateDoc(doc(db, 'medicine_requests', selectedRequest.id), {
          status: 'completed'
        });
      }

      // 3. Send Notification to patient
      if (selectedRequest?.patientId) {
        await addDoc(collection(db, 'notifications'), {
          userId: selectedRequest.patientId,
          title: '📋 Medicine Form Ready',
          body: `Your medicine form has been prepared. Open your appointments to download.`,
          type: 'medicine_form',
          isRead: false,
          createdAt: serverTimestamp()
        });
      }

      alert('Medicine form sent to patient successfully!');
      setSelectedRequest(null);
      fetchData();
    } catch (err) {
      alert('Error sending form: ' + err.message);
    }
  };

  const handleDownloadPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const medRows = editorData.medicines
      .map(m => `
        <tr>
          <td style="padding: 6px 12px; border-bottom: 1px solid #f0f0f0; font-size: 13px; font-weight: bold; color: #111;">
            ${m.name}
          </td>
          <td style="padding: 6px 12px; border-bottom: 1px solid #f0f0f0; font-size: 13px; color: #444;">
            --- ${m.timing}
          </td>
        </tr>`)
      .join('');

    const genderTitle = editorData.gender || 'Mr.';
    const heShe = (genderTitle === 'Mrs.' || genderTitle === 'Ms.') ? 'SHE' : 'HE';

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <title>Medicine Form - ${editorData.patientName}</title>
  <style>
    body { font-family: Arial, sans-serif; background: #fff; margin: 0; padding: 0; }
    .page {
      width: 595px;
      min-height: 842px;
      margin: 20px auto;
      border: 2px solid #298FCA;
      position: relative;
      padding-bottom: 140px;
    }
    .header-bar {
      background: linear-gradient(135deg, #298FCA 0%, #1a6fa0 100%);
      padding: 18px 40px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: #fff;
    }
    .clinic-name { font-size: 26px; font-weight: 900; letter-spacing: 2px; }
    .clinic-tagline { font-size: 10px; color: #d0eeff; margin-top: 2px; }
    .green-bar { background-color: #ACCF37; height: 6px; }
    .doc-meta { padding: 14px 40px 8px; display: flex; justify-content: space-between; font-size: 12px; color: #333; }
    .divider { height: 1px; background: #e0e0e0; margin: 0 40px; }
    .subject-heading { text-align: center; font-size: 16px; font-weight: 900; letter-spacing: 2px; padding: 18px 40px 30px; }
    .body-text { padding: 0 40px; font-size: 13px; color: #222; line-height: 1.8; }
    .medicine-section { margin: 18px 40px; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden; }
    .medicine-header { background: #f8fafc; padding: 8px 12px; font-size: 11px; font-weight: 800; color: #298FCA; border-bottom: 1px solid #e0e0e0; }
    .medicine-table { width: 100%; border-collapse: collapse; }
    .payment-text { padding: 6px 40px 0; font-size: 12.5px; color: #222; }
    .seal-area { text-align: center; padding: 30px 40px 0; font-size: 10px; color: #555; }
    .footer-bar {
      background: linear-gradient(135deg, #298FCA 0%, #1a6fa0 100%);
      padding: 12px 40px;
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      box-sizing: border-box;
      display: flex;
      justify-content: space-between;
      color: #fff;
      font-size: 10px;
    }
  </style>
</head>
<body>
<div class="page">
  <div class="header-bar">
    <div>
      <div class="clinic-name">SPIRITUAL</div>
      <div class="clinic-tagline">WWW.SPIRITUALHOMEO.COM</div>
    </div>
    <div>
      <img src="data:image/png;base64,${APP_ICON_BASE64}" style="height: 45px; width: 45px; border-radius: 8px;" />
    </div>
  </div>
  <div class="green-bar"></div>
  <div class="doc-meta">
    <div>DATE: ${editorData.formDate}</div>
    <div>support@spiritualhomeo.com</div>
  </div>
  <div class="divider"></div>
  <div class="subject-heading">TO WHOM SO EVER IT MAY CONCERN</div>
  <div class="body-text">
    <p>THIS IS TO CERTIFY THAT <span style="color: #298FCA; font-weight: 900;">${genderTitle} ${editorData.patientName.toUpperCase()}</span> AGED ABOUT <strong>${editorData.age || '__'} YEARS</strong>, HAS BEEN UNDER OUR TREATMENT AT <strong>SPIRITUAL HOMEOPATHY</strong> FOR THE MANAGEMENT OF <span style="font-weight: 900;">${(editorData.subject || '').toUpperCase()}</span></p>
    <p>${heShe} NEEDED TO TAKE HOMEOPATHY MEDICINE FOR <strong>${editorData.duration} MONTHS</strong>. WE RECOMMENDED THAT ${genderTitle} ${editorData.patientName.toUpperCase()} CONTINUES TO FOLLOW THE PRESCRIBED MEDICATIONS.</p>
  </div>
  <div class="medicine-section">
    <div class="medicine-header">PRESCRIBED MEDICINES</div>
    <table class="medicine-table">${medRows}</table>
  </div>
  ${editorData.amountPaid ? `<div class="payment-text">Paid Rs.${editorData.amountPaid}/- for ${editorData.duration} Months consultation and medicines.</div>` : ''}
  <div class="seal-area">
    <br/><br/>
    <p style="font-style: italic;">This is a computer-generated document and does not require a physical signature.</p>
    <p style="margin-top: 4px;">Spiritual Homeopathy · KPHB</p>
  </div>
  <div class="footer-bar">
    <div>☎ 9030 176 176<br/>support@spiritualhomeo.com</div>
    <div style="text-align: right;">KPHB, Hyderabad, TS<br/>www.spiritualhomeo.com</div>
  </div>
</div>
<script>
  window.onload = function() { window.print(); }
</script>
</body>
</html>`;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const stopQrPolling = () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    setRazorpayQrCode(null);
  };

  const confirmPayment = async (method, paymentId = '', customAmount = null, splitDetails = null) => {
    if (!selectedBill) return;
    try {
      const isSplit = method === 'split';
      const amountPaid = customAmount !== null
        ? customAmount
        : (isSplit
          ? (Number(paymentDetails.cashAmount) + Number(paymentDetails.upiAmount))
          : Number(customFeeAmount || 600));

      const updatePayload = {
        paymentStatus: 'paid',
        paymentCollectedAt: new Date().toISOString(),
        paymentRequested: false,
        paymentMethod: method,
        amountPaid: amountPaid,
        paymentId: paymentId || (selectedBill.source === 'appointments' ? 'ONLINE_' : 'WALKIN_') + method.toUpperCase(),
        ...(isSplit ? {
          paymentSplitDetails: splitDetails || {
            cash: Number(paymentDetails.cashAmount),
            upi: Number(paymentDetails.upiAmount)
          }
        } : {})
      };

      const isAppointment = selectedBill.source === 'appointments';
      const docRef = isAppointment
        ? doc(db, 'appointments', selectedBill.id)
        : doc(db, 'patients', selectedBill.id);

      // Update payment status
      await updateDoc(docRef, updatePayload);

      // Sync corresponding patient document if already checked in / registered
      if (isAppointment) {
        try {
          let patientDocRef = null;
          if (selectedBill.patientId && selectedBill.patientId !== 'WALKIN_USER') {
            patientDocRef = doc(db, 'patients', selectedBill.patientId);
          } else {
            // Fallback: Find by phone
            const cleanPhone = (selectedBill.phone || '').replace(/\D/g, '').slice(-10);
            if (cleanPhone) {
              const qPatients = query(collection(db, 'patients'), where('phone', '==', cleanPhone));
              const snapPatients = await getDocs(qPatients);
              if (!snapPatients.empty) {
                patientDocRef = doc(db, 'patients', snapPatients.docs[0].id);
              }
            }
          }

          if (patientDocRef) {
            await updateDoc(patientDocRef, {
              paymentStatus: 'paid',
              amountPaid: amountPaid,
              paymentMethod: method
            });
          }
        } catch (err) {
          console.warn("Could not update corresponding patient document:", err);
        }
      }

      // Sync corresponding appointment document if it's a patient payment collection
      if (!isAppointment) {
        try {
          const apptDateStr = normalizeDateToYYYYMMDD(selectedBill.appointmentDate);
          const cleanPhone = (selectedBill.phone || '').replace(/\D/g, '').slice(-10);

          let qAppt = query(collection(db, 'appointments'), where('patientId', '==', selectedBill.id));
          let snapAppt = await getDocs(qAppt);

          if (snapAppt.empty && cleanPhone && apptDateStr) {
            qAppt = query(
              collection(db, 'appointments'),
              where('phone', '==', cleanPhone),
              where('dateString', '==', apptDateStr)
            );
            snapAppt = await getDocs(qAppt);
          }

          if (!snapAppt.empty) {
            for (const apptDoc of snapAppt.docs) {
              await updateDoc(doc(db, 'appointments', apptDoc.id), {
                paymentStatus: 'paid',
                amountPaid: amountPaid,
                paymentMethod: method,
                paymentId: paymentId || 'WALKIN_' + method.toUpperCase()
              });
            }
          }
        } catch (err) {
          console.warn("Could not sync corresponding appointment payment status:", err);
        }
      }

      // Record transaction
      const targetBranchId = selectedBill.branchId || userData?.branchId || 'KPHB';
      const targetBranchName = selectedBill.branchName || userData?.branchName || 'KPHB Branch';
      const doctorName = selectedBill.doctor || selectedBill.doctorName || 'General Doctor';

      if (isSplit) {
        const cashAmt = splitDetails ? splitDetails.cash : Number(paymentDetails.cashAmount);
        const upiAmt = splitDetails ? splitDetails.upi : Number(paymentDetails.upiAmount);
        if (cashAmt > 0) {
          await addDoc(collection(db, 'transactions'), {
            type: 'consultation',
            patientId: isAppointment ? (selectedBill.patientId || selectedBill.id) : selectedBill.id,
            patientName: selectedBill.fullName || 'Walk-in',
            amount: cashAmt,
            method: 'cash',
            branchId: targetBranchId,
            branchName: targetBranchName,
            recordedBy: auth.currentUser?.displayName || auth.currentUser?.email || 'Reception',
            paymentId: 'SPLIT_LEG1_CASH',
            doctor: doctorName,
            timestamp: serverTimestamp()
          });
        }
        if (upiAmt > 0) {
          await addDoc(collection(db, 'transactions'), {
            type: 'consultation',
            patientId: isAppointment ? (selectedBill.patientId || selectedBill.id) : selectedBill.id,
            patientName: selectedBill.fullName || 'Walk-in',
            amount: upiAmt,
            method: 'upi',
            branchId: targetBranchId,
            branchName: targetBranchName,
            recordedBy: auth.currentUser?.displayName || auth.currentUser?.email || 'Reception',
            paymentId: 'SPLIT_LEG2_UPI',
            doctor: doctorName,
            timestamp: serverTimestamp()
          });
        }
      } else {
        await addDoc(collection(db, 'transactions'), {
          type: 'consultation',
          patientId: isAppointment ? (selectedBill.patientId || selectedBill.id) : selectedBill.id,
          patientName: selectedBill.fullName || 'Walk-in',
          amount: amountPaid,
          method: method,
          branchId: targetBranchId,
          branchName: targetBranchName,
          recordedBy: auth.currentUser?.displayName || auth.currentUser?.email || 'Reception',
          paymentId: paymentId || '',
          doctor: doctorName,
          timestamp: serverTimestamp()
        });
      }

      // Send payment receipt notification
      try {
        await addDoc(collection(db, 'notifications'), {
          userId: isAppointment ? (selectedBill.patientId || selectedBill.id) : selectedBill.id,
          title: '💳 Payment Received',
          body: `Payment of ₹${amountPaid} has been collected successfully via ${method.toUpperCase()} at the counter.`,
          type: 'payment_receipt',
          isRead: false,
          createdAt: serverTimestamp()
        });
      } catch (notifErr) {
        console.warn("Could not create receipt notification:", notifErr);
      }

      // Add patient to patient_list collection after payment completion
      try {
        await addDoc(collection(db, 'patient_list'), {
          patientId: isAppointment ? (selectedBill.patientId || selectedBill.id) : selectedBill.id,
          fullName: selectedBill.fullName || selectedBill.patientName || 'Online Patient',
          phone: selectedBill.phone || '',
          email: selectedBill.email || '',
          regId: selectedBill.registrationId || selectedBill.regId || '',
          doctor: selectedBill.doctor || selectedBill.doctorName || '',
          branchId: targetBranchId,
          branchName: targetBranchName,
          paymentStatus: 'paid',
          paymentAmount: amountPaid,
          paymentMethod: method,
          paymentCollectedAt: serverTimestamp(),
          appointmentDate: selectedBill.appointmentDate || selectedBill.date || selectedBill.dateString || '',
          appointmentTime: selectedBill.appointmentTime || selectedBill.timeSlot || '',
          followUpDate: selectedBill.followUpDate || '',
          followUpInterval: selectedBill.followUpInterval || '',
          addedBy: userData?.name || 'Staff',
          timestamp: serverTimestamp()
        });
      } catch (listErr) {
        console.warn("Could not add patient to patient_list:", listErr);
      }

      alert('Payment collected successfully!');
      stopQrPolling();
      setShowPayModal(false);
      setSelectedBill(null);
      fetchData();
    } catch (err) {
      alert('Error updating payment: ' + err.message);
    }
  };

  const generateRazorpayQR = async () => {
    if (loadingQr) return;
    setLoadingQr(true);
    setRazorpayQrCode(null);
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }

    try {
      const authHeader = 'Basic ' + window.btoa(RAZORPAY_KEY_ID + ':' + RAZORPAY_KEY_SECRET);
      const feeAmount = Number(customFeeAmount || 600);

      const response = await fetch('https://api.razorpay.com/v1/qr_codes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': authHeader
        },
        body: JSON.stringify({
          type: 'upi_qr',
          name: 'Spiritual Homeopathy Clinic',
          usage: 'single_use',
          fixed_amount: true,
          amount: Math.round(Number(feeAmount) * 100),
          description: `Consultation fee for ${selectedBill.fullName || 'Patient'}`
        })
      });

      const qrData = await response.json();

      if (qrData && qrData.id) {
        setRazorpayQrCode(qrData);

        // Poll every 4 seconds for payment confirmation
        pollingRef.current = setInterval(async () => {
          try {
            const checkRes = await fetch(`https://api.razorpay.com/v1/qr_codes/${qrData.id}/payments`, {
              headers: { 'Authorization': authHeader }
            });
            const payData = await checkRes.json();
            if (payData?.items?.length > 0) {
              const paid = payData.items.find(item => item.status === 'captured' || item.status === 'authorized');
              if (paid) {
                clearInterval(pollingRef.current);
                pollingRef.current = null;
                await confirmPayment('upi', paid.id);
              }
            }
          } catch (pollErr) {
            console.warn('QR Poll Error:', pollErr);
          }
        }, 4000);
      } else {
        alert('QR Error: ' + (qrData?.error?.description || 'Failed to generate Razorpay QR.'));
      }
    } catch (e) {
      alert('Network Error: Could not connect to Razorpay.');
      console.error('Razorpay QR Error:', e);
    } finally {
      setLoadingQr(false);
    }
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleRazorpayCheckout = async () => {
    setProcessingRzp(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        alert('Razorpay Checkout SDK failed to load. Please check your internet connection.');
        setProcessingRzp(false);
        return;
      }

      const feeAmount = Number(customFeeAmount || 600);
      const cleanPhone = (selectedBill.phone || '').replace(/\D/g, '').slice(-10);

      const options = {
        key: RAZORPAY_KEY_ID,
        amount: Math.round(Number(feeAmount) * 100), // in paise
        currency: 'INR',
        name: 'Spiritual Homeopathy Clinic',
        description: `Consultation Fee - ${selectedBill.fullName || 'Patient'}`,
        image: 'https://i.imgur.com/3g7A6tw.png',
        handler: async function (response) {
          const paymentId = response.razorpay_payment_id;
          await confirmPayment('razorpay', paymentId);
        },
        prefill: {
          name: selectedBill.fullName || '',
          contact: cleanPhone || '',
          email: selectedBill.email || ''
        },
        theme: {
          color: '#258ec8'
        },
        modal: {
          ondismiss: function () {
            setProcessingRzp(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error('Error opening Razorpay:', err);
      alert('Razorpay Checkout Error: ' + err.message);
    } finally {
      setProcessingRzp(false);
    }
  };

  const handleSendFeeToPatient = async () => {
    if (!selectedBill) return;
    try {
      const collectionName = selectedBill.source === 'appointments' ? 'appointments' : 'patients';
      const ref = doc(db, collectionName, selectedBill.id);

      await updateDoc(ref, {
        paymentRequested: true,
        requestedAmount: Number(customFeeAmount),
        paymentRequestedAt: serverTimestamp()
      });

      alert(`Consultation fee request of ₹${customFeeAmount} sent successfully to the patient app!`);

      setShowPayModal(false);
      setSelectedBill(null);
      fetchData();
    } catch (e) {
      console.error("Error sending fee to patient:", e);
      alert("Failed to send payment request.");
    }
  };

  const handleCollectPayment = async (e) => {
    e.preventDefault();
    if (paymentDetails.method === 'split') {
      const totalSplit = Number(paymentDetails.cashAmount) + Number(paymentDetails.upiAmount);
      if (totalSplit !== Number(customFeeAmount)) {
        alert(`Split amounts (₹${totalSplit}) must equal the total fee (₹${customFeeAmount})`);
        return;
      }
    }
    if (paymentDetails.method === 'razorpay_checkout') {
      await handleRazorpayCheckout();
    } else if (paymentDetails.method === 'razorpay_qr') {
      if (!razorpayQrCode) {
        await generateRazorpayQR();
      }
    } else {
      await confirmPayment(paymentDetails.method);
    }
  };

  const filteredPatients = patients.filter(p => {
    if (!matchBranch(p)) return false;

    const qLower = (searchQuery || '').toLowerCase().trim();
    if (!qLower) return true;
    return (
      (p.fullName || '').toLowerCase().includes(qLower) ||
      (p.phone || '').includes(qLower) ||
      (p.registrationId || '').toLowerCase().includes(qLower)
    );
  });

  const totalPages = Math.ceil(filteredPatients.length / patientsPerPage) || 1;
  const startIndex = (patientsCurrentPage - 1) * patientsPerPage;
  const paginatedPatients = filteredPatients.slice(startIndex, startIndex + patientsPerPage);

  return (
    <div className="app-container">
      <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '16px', borderBottom: '1px solid rgba(0,0,0,0.1)' }}>
          <img src={logo} alt="Logo" style={{ height: '40px' }} />
          {!isCollapsed && <span style={{ color: 'var(--primary-color)', fontWeight: '700', fontSize: '0.9rem' }}>SPH Receptionist</span>}
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, marginTop: '20px' }}>
          <button onClick={() => handleSidebarTabClick('dashboard')} className={`sidebar-btn ${activeTab === 'dashboard' ? 'active' : ''}`}>
            <BookOpen size={16} /> <span className="sidebar-text">Dashboard</span>
          </button>
          <button onClick={() => handleSidebarTabClick('register')} className={`sidebar-btn ${activeTab === 'register' ? 'active' : ''}`}>
            {!targetsSet && !loadingTargets ? <Lock size={16} style={{ color: 'var(--danger)' }} /> : <Plus size={16} />}
            <span className="sidebar-text" style={!targetsSet && !loadingTargets ? { color: 'var(--danger)' } : {}}>{!targetsSet && !loadingTargets ? 'Locked' : 'Book Appointment'}</span>
          </button>
          <button onClick={() => handleSidebarTabClick('patients')} className={`sidebar-btn ${activeTab === 'patients' ? 'active' : ''}`}>
            <Users size={16} />
            <span className="sidebar-text">Patient List</span>
          </button>
          <button onClick={() => handleSidebarTabClick('requests')} className={`sidebar-btn ${activeTab === 'requests' ? 'active' : ''}`}>
            <FileText size={16} />
            <span className="sidebar-text">Medicine Requests</span>
          </button>
          <button onClick={() => handleSidebarTabClick('billing')} className={`sidebar-btn ${activeTab === 'billing' ? 'active' : ''}`}>
            <Briefcase size={16} />
            <span className="sidebar-text">Billing / Payments</span>
          </button>
          <button onClick={() => handleSidebarTabClick('packages')} className={`sidebar-btn ${activeTab === 'packages' ? 'active' : ''}`}>
            <Briefcase size={16} />
            <span className="sidebar-text">Package Members</span>
          </button>
          <button onClick={() => handleSidebarTabClick('shipping')} className={`sidebar-btn ${activeTab === 'shipping' ? 'active' : ''}`}>
            <Upload size={16} />
            <span className="sidebar-text">Shiprocket Shipping</span>
          </button>
          <button onClick={() => handleSidebarTabClick('products-billing')} className={`sidebar-btn ${activeTab === 'products-billing' ? 'active' : ''}`}>
            <Coins size={16} />
            <span className="sidebar-text">Products Billing</span>
          </button>
          <button onClick={() => handleSidebarTabClick('followups')} className={`sidebar-btn ${activeTab === 'followups' ? 'active' : ''}`}>
            <Clock size={16} />
            <span className="sidebar-text">Follow-ups</span>
          </button>
        </nav>
        <button onClick={handleLogout} className="sidebar-btn" style={{ marginTop: 'auto', color: '#fca5a5' }}>
          <LogOut size={16} /> <span className="sidebar-text">Sign Out</span>
        </button>
      </aside>

      <main className="main-content">
        {/* DASHBOARD VIEW */}
        {activeTab === 'dashboard' && (() => {
          const localToday = new Date();
          const yyyy = localToday.getFullYear();
          const mm = String(localToday.getMonth() + 1).padStart(2, '0');
          const dd = String(localToday.getDate()).padStart(2, '0');
          const todayStr = `${yyyy}-${mm}-${dd}`;
          const todayStrDDMMYYYY = `${dd}/${mm}/${yyyy}`;

          const tomorrowObj = new Date(localToday.getTime() + 24 * 60 * 60 * 1000);
          const tomorrowYYYY = tomorrowObj.getFullYear();
          const tomorrowMM = String(tomorrowObj.getMonth() + 1).padStart(2, '0');
          const tomorrowDD = String(tomorrowObj.getDate()).padStart(2, '0');
          const tomorrowStr = `${tomorrowYYYY}-${tomorrowMM}-${tomorrowDD}`;

          // Merge appointments and patients into a unified queue list
          const unifiedList = [];

          // Add booked appointments (online bookings) that are not checked in
          appointments.forEach(appt => {
            if (!matchBranch(appt)) return;

            const apptDateStr = normalizeDateToYYYYMMDD(appt.date || appt.dateString);
            const isBooked = !appt.checkedInAt && appt.status !== 'cancelled' && appt.status !== 'completed' && appt.status !== 'done';
            if (isBooked) {
              unifiedList.push({
                id: appt.id,
                source: 'appointments',
                type: 'booked',
                fullName: appt.patientName,
                phone: appt.phone || appt.patientPhone || 'N/A',
                email: appt.email || '',
                date: apptDateStr,
                timeSlot: appt.timeSlot || 'N/A',
                doctor: appt.doctorName,
                complaint: appt.subject || appt.symptoms || 'N/A',
                status: 'booked',
                paymentStatus: appt.paymentStatus || 'pending',
                raw: appt
              });
            }
          });

          // Add checked-in entries from patients queue
          patients.forEach(p => {
            if (!matchBranch(p)) return;

            const pDateStr = normalizeDateToYYYYMMDD(p.appointmentDate);
            const statusLower = (p.status || 'waiting').toLowerCase();
            unifiedList.push({
              id: p.id,
              source: 'patients',
              type: statusLower,
              fullName: p.fullName,
              phone: p.phone || 'N/A',
              email: p.email || '',
              date: pDateStr,
              timeSlot: p.appointmentTime || 'N/A',
              doctor: p.doctor || 'N/A',
              complaint: p.complaint || p.subject || 'N/A',
              status: statusLower, // 'waiting', 'in-consultation', 'completed', 'done'
              paymentStatus: p.paymentStatus || 'pending',
              registrationId: p.registrationId || 'N/A',
              raw: p
            });
          });

          // Apply Date Filters
          const dateFilteredList = unifiedList.filter(item => {
            if (dateFilter === 'today') {
              return item.date === todayStr;
            } else if (dateFilter === 'tomorrow') {
              return item.date === tomorrowStr;
            } else if (dateFilter === 'upcoming') {
              return item.date >= todayStr;
            } else if (dateFilter === 'custom') {
              return item.date === customDate;
            }
            return true;
          });

          // Sort unified list chronologically, but respect queueOrder if defined
          dateFilteredList.sort((a, b) => {
            if (a.date !== b.date) {
              return a.date.localeCompare(b.date);
            }
            if (a.doctor !== b.doctor) {
              return a.doctor.localeCompare(b.doctor);
            }
            const order = { 'in-consultation': 1, 'waiting': 2, 'booked': 2, 'completed': 3, 'done': 3 };
            const statusDiff = (order[a.status] || 9) - (order[b.status] || 9);
            if (statusDiff !== 0) return statusDiff;

            const qA = typeof a.raw?.queueOrder === 'number' ? a.raw.queueOrder : Infinity;
            const qB = typeof b.raw?.queueOrder === 'number' ? b.raw.queueOrder : Infinity;
            if (qA !== qB) return qA - qB;

            const tA = parseTimeStr(a.timeSlot);
            const tB = parseTimeStr(b.timeSlot);
            if (tA !== tB) return tA - tB;

            const timeA = a.raw?.createdAt?.toDate ? a.raw.createdAt.toDate().getTime() : (a.raw?.createdAt ? new Date(a.raw.createdAt).getTime() : 0);
            const timeB = b.raw?.createdAt?.toDate ? b.raw.createdAt.toDate().getTime() : (b.raw?.createdAt ? new Date(b.raw.createdAt).getTime() : 0);
            return timeA - timeB;
          });

          // Apply Status Filters
          const finalFilteredList = dateFilteredList.filter(item => {
            if (statusFilter === 'upcoming') return ['booked', 'waiting', 'in-consultation'].includes(item.status);
            if (statusFilter === 'awaiting-payment') return item.status === 'completed';
            if (statusFilter === 'completed') return item.status === 'done';
            return true;
          });

          // Status-specific counts under the selected date scope
          const upcomingCount = dateFilteredList.filter(item => ['booked', 'waiting', 'in-consultation'].includes(item.status)).length;
          const awaitingPaymentCount = dateFilteredList.filter(item => item.status === 'completed').length;
          const completedCount = dateFilteredList.filter(item => item.status === 'done').length;

          return (
            <div className="fade-in">
              <div className="flex-between" style={{ marginBottom: '24px' }}>
                <div>
                  <h2>Reception Dashboard</h2>
                  <p style={{ color: 'var(--text-muted)' }}>Overview of clinic queues and upcoming appointments</p>
                </div>
              </div>

              {/* Statistic Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid var(--secondary)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Live Queue</span>
                  <span style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--secondary)' }}>
                    {dateFilteredList.filter(item => (item.status === 'waiting' || item.status === 'in-consultation')).length} Patients
                  </span>
                </div>
                <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid var(--primary-color)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Upcoming Appointments</span>
                  <span style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--primary-color)' }}>
                    {dateFilteredList.filter(item => item.status === 'booked').length} Booked
                  </span>
                </div>
                <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid #f59e0b', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Pending Medicine Requests</span>
                  <span style={{ fontSize: '1.8rem', fontWeight: 800, color: '#f59e0b' }}>
                    {medRequests.filter(r => {
                      const reqDateStr = normalizeDateToYYYYMMDD(r.requestedAt || r.date || r.createdAt);
                      const targetDateStr = dateFilter === 'today' ? todayStr : (dateFilter === 'tomorrow' ? tomorrowStr : (dateFilter === 'custom' ? customDate : todayStr));
                      return matchBranch(r) && r.status !== 'completed' && reqDateStr === targetDateStr;
                    }).length} Requests
                  </span>
                </div>
                <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid #ef4444', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Counter Pending Bills</span>
                  <span style={{ fontSize: '1.8rem', fontWeight: 800, color: '#ef4444' }}>
                    {bills.filter(b => {
                      const billDateStr = normalizeDateToYYYYMMDD(b.appointmentDate || b.date || b.createdAt);
                      const targetDateStr = dateFilter === 'today' ? todayStr : (dateFilter === 'tomorrow' ? tomorrowStr : (dateFilter === 'custom' ? customDate : todayStr));
                      return matchBranch(b) && billDateStr === targetDateStr;
                    }).length} Pending
                  </span>
                </div>
              </div>

              {/* Interactive Date Filter Bar */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => setDateFilter('today')}
                    className={`btn-secondary ${dateFilter === 'today' ? 'active' : ''}`}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontWeight: '600',
                      fontSize: '13px',
                      background: dateFilter === 'today' ? 'var(--primary-color)' : 'rgba(255,255,255,0.05)',
                      color: dateFilter === 'today' ? '#fff' : 'var(--text-main)',
                      border: dateFilter === 'today' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                    }}
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setDateFilter('tomorrow')}
                    className={`btn-secondary ${dateFilter === 'tomorrow' ? 'active' : ''}`}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontWeight: '600',
                      fontSize: '13px',
                      background: dateFilter === 'tomorrow' ? 'var(--primary-color)' : 'rgba(255,255,255,0.05)',
                      color: dateFilter === 'tomorrow' ? '#fff' : 'var(--text-main)',
                      border: dateFilter === 'tomorrow' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                    }}
                  >
                    Tomorrow
                  </button>
                  <button
                    onClick={() => setDateFilter('upcoming')}
                    className={`btn-secondary ${dateFilter === 'upcoming' ? 'active' : ''}`}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontWeight: '600',
                      fontSize: '13px',
                      background: dateFilter === 'upcoming' ? 'var(--primary-color)' : 'rgba(255,255,255,0.05)',
                      color: dateFilter === 'upcoming' ? '#fff' : 'var(--text-main)',
                      border: dateFilter === 'upcoming' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                    }}
                  >
                    Upcoming (All Future)
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text-muted)' }}>Custom Date:</span>
                  <input
                    type="date"
                    value={customDate}
                    onChange={(e) => {
                      setCustomDate(e.target.value);
                      setDateFilter('custom');
                    }}
                    className="glass-input"
                    style={{
                      padding: '6px 12px',
                      fontSize: '13px',
                      width: '160px',
                      border: dateFilter === 'custom' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                    }}
                  />
                </div>
              </div>

              {/* Interactive Status Tabs Bar */}
              <div style={{
                display: 'flex',
                gap: '12px',
                borderBottom: '1px solid var(--border-color)',
                marginBottom: '20px',
                paddingBottom: '2px',
                overflowX: 'auto'
              }}>
                {[
                  { id: 'upcoming', label: 'Upcoming', count: upcomingCount, color: 'var(--primary-color)' },
                  { id: 'awaiting-payment', label: 'Awaiting Payment', count: awaitingPaymentCount, color: '#f59e0b' },
                  { id: 'completed', label: 'Completed', count: completedCount, color: '#10b981' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setStatusFilter(tab.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      borderBottom: statusFilter === tab.id ? '3px solid var(--primary-color)' : '3px solid transparent',
                      color: statusFilter === tab.id ? 'var(--text-main)' : 'var(--text-muted)',
                      padding: '8px 16px',
                      fontWeight: statusFilter === tab.id ? '700' : '500',
                      fontSize: '14px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      transition: 'all 0.2s ease',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <span>{tab.label}</span>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: '700',
                      background: statusFilter === tab.id ? (tab.color || 'var(--primary-color)') : 'rgba(0,0,0,0.05)',
                      color: statusFilter === tab.id ? '#fff' : 'var(--text-muted)',
                      padding: '2px 8px',
                      borderRadius: '10px',
                      transition: 'all 0.2s ease'
                    }}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Unified Queue Table */}
              <div className="table-container glass-panel">
                <table>
                  <thead>
                    <tr>
                      <th>Time & Date</th>
                      <th>Patient Name</th>
                      <th>Contact</th>
                      <th>Doctor</th>
                      <th>Subject / Symptoms</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {finalFilteredList.length === 0 ? (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>
                          No patient records found matching the selected filters.
                        </td>
                      </tr>
                    ) : (
                      finalFilteredList.map(item => {
                        const statusBadgeBg =
                          item.status === 'booked' ? 'rgba(37, 142, 200, 0.15)' :
                            item.status === 'waiting' ? 'rgba(168, 206, 58, 0.15)' :
                              item.status === 'in-consultation' ? 'rgba(245, 158, 11, 0.15)' :
                                'rgba(16, 185, 129, 0.15)';
                        const statusBadgeColor =
                          item.status === 'booked' ? 'var(--primary-color)' :
                            item.status === 'waiting' ? '#8fb82e' :
                              item.status === 'in-consultation' ? '#d97706' :
                                '#10b981';
                        const statusBadgeBorder =
                          item.status === 'booked' ? '1px solid rgba(37, 142, 200, 0.3)' :
                            item.status === 'waiting' ? '1px solid rgba(168, 206, 58, 0.3)' :
                              item.status === 'in-consultation' ? '1px solid rgba(245, 158, 11, 0.3)' :
                                '1px solid rgba(16, 185, 129, 0.3)';
                        const statusText = item.status;
                        const isActive = item.status === 'booked' || item.status === 'waiting' || item.status === 'in-consultation' || item.status === 'pending';
                        const isDragging = draggedItem && draggedItem.id === item.id;

                        return (
                          <tr
                            key={`${item.source}-${item.id}`}
                            draggable={isActive}
                            onDragStart={(e) => {
                              if (isActive) {
                                setDraggedItem(item);
                                e.dataTransfer.effectAllowed = 'move';
                              }
                            }}
                            onDragOver={(e) => {
                              if (isActive && draggedItem && draggedItem.id !== item.id && draggedItem.doctor === item.doctor && normalizeBranch(draggedItem.raw?.branchId || draggedItem.raw?.branchName) === normalizeBranch(item.raw?.branchId || item.raw?.branchName)) {
                                e.preventDefault();
                                e.dataTransfer.dropEffect = 'move';
                              }
                            }}
                            onDrop={async (e) => {
                              e.preventDefault();
                              if (!draggedItem || draggedItem.id === item.id) return;

                              // Filter active patients for doctor/branch to determine new order
                              const activePatients = unifiedList.filter(p =>
                                p.doctor === draggedItem.doctor &&
                                normalizeBranch(p.raw?.branchId || p.raw?.branchName) === normalizeBranch(draggedItem.raw?.branchId || draggedItem.raw?.branchName) &&
                                (p.status === 'waiting' || p.status === 'booked' || p.status === 'in-consultation' || p.status === 'pending')
                              );

                              activePatients.sort((x, y) => {
                                const qX = typeof x.raw?.queueOrder === 'number' ? x.raw.queueOrder : Infinity;
                                const qY = typeof y.raw?.queueOrder === 'number' ? y.raw.queueOrder : Infinity;
                                if (qX !== qY) return qX - qY;

                                const tX = parseTimeStr(x.timeSlot);
                                const tY = parseTimeStr(y.timeSlot);
                                if (tX !== tY) return tX - tY;

                                const timeX = x.raw?.createdAt?.toDate ? x.raw.createdAt.toDate().getTime() : (x.raw?.createdAt ? new Date(x.raw.createdAt).getTime() : 0);
                                const timeY = y.raw?.createdAt?.toDate ? y.raw.createdAt.toDate().getTime() : (y.raw?.createdAt ? new Date(y.raw.createdAt).getTime() : 0);
                                return timeX - timeY;
                              });

                              const currentIndex = activePatients.findIndex(p => p.id === draggedItem.id);
                              const targetIndex = activePatients.findIndex(p => p.id === item.id);
                              if (currentIndex === -1 || targetIndex === -1) return;

                              try {
                                const updatedPatients = [...activePatients];
                                const [removed] = updatedPatients.splice(currentIndex, 1);
                                updatedPatients.splice(targetIndex, 0, removed);

                                const batchUpdates = updatedPatients.map((p, idx) => {
                                  const ref = doc(db, p.source === 'appointments' ? 'appointments' : 'patients', p.id);
                                  return updateDoc(ref, { queueOrder: idx });
                                });

                                await Promise.all(batchUpdates);
                                setDraggedItem(null);
                              } catch (err) {
                                console.error("Error updating queueOrder on drop:", err);
                              }
                            }}
                            onDragEnd={() => setDraggedItem(null)}
                            style={{
                              opacity: isDragging ? 0.4 : 1,
                              cursor: isActive ? 'grab' : 'default',
                              backgroundColor: isDragging ? '#f1f5f9' : 'transparent',
                              transition: 'all 0.2s ease'
                            }}
                          >
                            <td style={{ fontWeight: '600' }}>
                              {(() => {
                                const dObj = new Date(item.date);
                                const formattedDStr = isNaN(dObj.getTime()) ? item.date : `${String(dObj.getDate()).padStart(2, '0')}/${String(dObj.getMonth() + 1).padStart(2, '0')}/${dObj.getFullYear()}`;
                                return `${formattedDStr} - ${item.timeSlot}`;
                              })()}
                            </td>
                            <td style={{ fontWeight: '600' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                {(() => {
                                  const isWaiting = item.status === 'waiting' || item.status === 'booked' || item.status === 'in-consultation' || item.status === 'pending';
                                  if (!isWaiting) return null;

                                  const activePatients = dateFilteredList.filter(p =>
                                    p.doctor === item.doctor &&
                                    normalizeBranch(p.raw?.branchId || p.raw?.branchName) === normalizeBranch(item.raw?.branchId || item.raw?.branchName) &&
                                    (p.status === 'waiting' || p.status === 'booked' || p.status === 'in-consultation' || p.status === 'pending')
                                  );

                                  activePatients.sort((x, y) => {
                                    const qX = typeof x.raw?.queueOrder === 'number' ? x.raw.queueOrder : Infinity;
                                    const qY = typeof y.raw?.queueOrder === 'number' ? y.raw.queueOrder : Infinity;
                                    if (qX !== qY) return qX - qY;

                                    const tX = parseTimeStr(x.timeSlot);
                                    const tY = parseTimeStr(y.timeSlot);
                                    if (tX !== tY) return tX - tY;

                                    const timeX = x.raw?.createdAt?.toDate ? x.raw.createdAt.toDate().getTime() : (x.raw?.createdAt ? new Date(x.raw.createdAt).getTime() : 0);
                                    const timeY = y.raw?.createdAt?.toDate ? y.raw.createdAt.toDate().getTime() : (y.raw?.createdAt ? new Date(y.raw.createdAt).getTime() : 0);
                                    return timeX - timeY;
                                  });

                                  const idx = activePatients.findIndex(p => p.id === item.id);
                                  if (idx === -1) return null;
                                  return (
                                    <span style={{
                                      fontSize: '11px',
                                      fontWeight: '800',
                                      background: 'rgba(37, 142, 200, 0.15)',
                                      color: 'var(--secondary-color)',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                    }}>
                                      Q{idx + 1}
                                    </span>
                                  );
                                })()}
                                <button
                                  onClick={() => openPatientFile(item)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--primary-color)',
                                    textDecoration: 'underline',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    padding: 0,
                                    textAlign: 'left'
                                  }}
                                >
                                  {item.fullName}
                                </button>
                              </div>
                              {item.registrationId && item.registrationId !== 'N/A' && (
                                <div style={{ fontSize: '11px', color: 'var(--primary-color)', marginTop: '2px' }}>
                                  Reg ID: {item.registrationId}
                                </div>
                              )}
                            </td>
                            <td>
                              {item.phone}
                              {item.email && (
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                                  {item.email}
                                </div>
                              )}
                            </td>
                            <td style={{ fontWeight: '500' }}>{item.doctor}</td>
                            <td>
                              <div style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.complaint || item.subject || item.symptoms}>
                                {item.complaint || item.subject || item.symptoms || 'N/A'}
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                {/* WhatsApp Icon Button */}
                                <button
                                  onClick={() => handleWhatsAppContact(item)}
                                  title="WhatsApp"
                                  style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    border: '1.5px solid #25d366',
                                    background: 'rgba(37,211,102,0.07)',
                                    color: '#25d366',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    flexShrink: 0
                                  }}
                                >
                                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                    <path d="M12.031 2C6.49 2 2 6.49 2 12.03c0 1.768.46 3.491 1.335 5.015L2 22l5.13-1.348a9.98 9.98 0 0 0 4.901 1.28c5.54 0 10.03-4.49 10.03-10.03C22.062 6.49 17.571 2 12.031 2zm6.182 14.18c-.272.766-1.356 1.394-1.922 1.49-.49.082-.99.04-2.884-.716-2.42-.968-3.958-3.414-4.08-3.576-.118-.162-.962-1.282-.962-2.444 0-1.162.612-1.73.83-1.964.218-.236.478-.294.636-.294.158 0 .316.002.454.008.146.006.342-.056.536.41.2.48.682 1.662.742 1.782.06.12.1.258.02.418-.08.16-.178.272-.294.408-.118.136-.248.304-.354.408-.12.118-.244.246-.104.484.14.238.622 1.026 1.334 1.66.92.818 1.694 1.07 1.932 1.19.238.12.378.102.518-.058.14-.16.6-1.012.76-1.356.16-.344.318-.288.536-.208.218.08 1.382.652 1.62.77.238.118.396.176.456.276.06.1.06.58-.212 1.346z" />
                                  </svg>
                                </button>

                                {/* Reschedule Icon Button */}
                                {(item.status !== 'completed' && item.status !== 'done') && (
                                  <button
                                    onClick={() => handleOpenReschedule(item)}
                                    title="Reschedule"
                                    style={{
                                      width: '32px',
                                      height: '32px',
                                      borderRadius: '50%',
                                      border: '1.5px solid var(--primary-color)',
                                      background: 'rgba(37,142,200,0.07)',
                                      color: 'var(--primary-color)',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      cursor: 'pointer',
                                      flexShrink: 0
                                    }}
                                  >
                                    <CalendarClock size={15} />
                                  </button>
                                )}

                                {/* Payment Status */}
                                {item.paymentStatus === 'paid' && (
                                  <span style={{ fontSize: '11px', color: '#10b981', fontWeight: '700' }}>
                                    ✓ Paid
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {/* PATIENT LIST VIEW */}
        {activeTab === 'patients' && (
          <div className="fade-in">
            <div className="flex-between" style={{ marginBottom: '24px' }}>
              <div>
                <h2>Patient Records</h2>
                <p style={{ color: 'var(--text-muted)' }}>Search and view active patient files</p>
              </div>
              <button className="btn-primary" onClick={() => handleSidebarTabClick('register')}>
                <Plus size={16} /> Register Patient
              </button>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <input
                  type="text"
                  placeholder="Search by Patient Name or Phone Number..."
                  className="glass-input"
                  style={{ paddingLeft: '40px' }}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <div className="table-container glass-panel">
              <table>
                <thead>
                  <tr>
                    <th>Reg ID</th>
                    <th>Name</th>
                    <th>Contact</th>
                    <th>Subject</th>
                    <th>Doctor</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {patientsLoading ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                        <span className="spinner" style={{ marginRight: '8px' }}>⏳</span> Loading patient records...
                      </td>
                    </tr>
                  ) : patientsList.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px' }}>No patients found.</td>
                    </tr>
                  ) : (
                    patientsList.map(p => (
                      <tr key={p.id}>
                        <td style={{ color: 'var(--primary-color)', fontWeight: '600' }}>{p.registrationId || 'N/A'}</td>
                        <td style={{ fontWeight: '600' }}>
                          <button
                            onClick={() => openPatientFile({ id: p.id, source: 'patients', raw: p, ...p })}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--primary-color)',
                              textDecoration: 'underline',
                              fontWeight: '600',
                              cursor: 'pointer',
                              padding: 0,
                              textAlign: 'left'
                            }}
                          >
                            {p.fullName}
                          </button>
                        </td>
                        <td>{p.phone}<br /><small style={{ color: 'var(--text-muted)' }}>{p.email}</small></td>
                        <td>{p.complaint || p.subject || p.symptoms || 'N/A'}</td>
                        <td>{p.doctor || 'N/A'}</td>
                        <td>{p.appointmentDate || 'N/A'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {(patientsList.length > 0 || patientsCurrentPage > 1) && (
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '20px',
                padding: '12px 20px',
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Showing {(patientsCurrentPage - 1) * patientsPerPage + (patientsList.length > 0 ? 1 : 0)} to {(patientsCurrentPage - 1) * patientsPerPage + patientsList.length} records
                </span>
                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Page Size:</span>
                    <select
                      value={patientsPerPage}
                      onChange={(e) => setPatientsPerPage(Number(e.target.value))}
                      className="glass-input"
                      style={{ padding: '4px 8px', fontSize: '12px', width: '70px', height: '30px' }}
                    >
                      <option value={10}>10</option>
                      <option value={15}>15</option>
                      <option value={20}>20</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      onClick={() => loadPatientsPage(patientsCurrentPage - 1)}
                      disabled={patientsCurrentPage === 1 || patientsLoading}
                      className="btn-secondary"
                      style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '12px' }}
                    >
                      Previous
                    </button>
                    <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-main)', padding: '0 8px' }}>
                      Page {patientsCurrentPage}
                    </span>
                    <button
                      onClick={() => loadPatientsPage(patientsCurrentPage + 1)}
                      disabled={!hasNextPage || patientsLoading}
                      className="btn-secondary"
                      style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '12px' }}
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* REGISTER PATIENT VIEW */}
        {activeTab === 'register' && (
          <div className="fade-in" style={{ maxWidth: '900px', margin: '0 auto' }}>
            {/* Header with Title */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{ backgroundColor: 'var(--primary-color)', borderRadius: '10px', padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(14, 165, 233, 0.2)' }}>
                <CalendarPlus size={24} color="#fff" />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '700', color: 'var(--text-main)' }}>Book Appointment</h2>
                <p style={{ margin: '2px 0 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Schedule walk-in and online patient visits easily</p>
              </div>
            </div>

            {/* Search Bar */}
            <div style={{ position: 'relative', marginBottom: '20px', zIndex: 50 }}>
              <div style={{ display: 'flex', alignItems: 'center', backgroundColor: '#fff', borderRadius: '8px', padding: '6px 12px', border: '1px solid var(--border-color)', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
                <Search size={18} color="var(--text-muted)" style={{ margin: '0 8px' }} />
                <input
                  type="text"
                  placeholder="Search by patient name or 10-digit mobile number to auto-fill..."
                  value={globalSearchText}
                  onChange={handleSearchPatient}
                  style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: '0.85rem', color: 'var(--text-main)' }}
                />
                {isSearchingGlobal && <span style={{ color: 'var(--primary-color)', fontSize: '0.75rem', fontWeight: '600', marginRight: '12px' }}>Searching...</span>}
                {globalSearchText.length > 0 && !isSearchingGlobal && (
                  <button type="button" onClick={() => { setGlobalSearchText(''); setGlobalSearchResults([]); }} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', marginRight: '12px' }}>
                    <X size={18} color="var(--text-muted)" />
                  </button>
                )}
                <div style={{ backgroundColor: 'rgba(14, 165, 233, 0.1)', color: 'var(--primary-color)', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <UserSearch size={14} color="var(--primary-color)" /> Search Patient
                </div>
              </div>
              {/* Search Results Dropdown */}
              {globalSearchResults.length > 0 && (
                <div style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', overflow: 'hidden', border: '1px solid var(--border-color)', maxHeight: '300px', overflowY: 'auto' }}>
                  {globalSearchResults.map((patient, index) => (
                    <div
                      key={patient.id}
                      onClick={() => {
                        setPatientForm({
                          ...patientForm,
                          fullName: patient.fullName || '',
                          phone: patient.phone || '',
                          email: patient.email || '',
                          source: patient.source || 'Walk-in',
                        });
                        setGlobalSearchText('');
                        setGlobalSearchResults([]);
                      }}
                      style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', borderBottom: index < globalSearchResults.length - 1 ? '1px solid #f1f5f9' : 'none', transition: 'background-color 0.2s ease' }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(14, 165, 233, 0.05)'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'rgba(14, 165, 233, 0.1)', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.9rem' }}>
                        {(patient.fullName || 'P').substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: '600', color: 'var(--text-main)', fontSize: '0.85rem' }}>{patient.fullName}</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '2px' }}>{patient.phone} • Branch: <strong style={{ color: 'var(--text-main)' }}>{patient.branchName || 'Unknown'}</strong></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ paddingBottom: '32px' }}>
              <form onSubmit={handleRegisterPatient}>

                {/* Patient Information Section */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <User size={18} color="var(--primary-color)" />
                  <span style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-main)' }}>Patient Information</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-main)', marginBottom: '4px', display: 'block' }}>Patient Name</label>
                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0 12px', height: '42px', backgroundColor: '#fff', transition: 'border-color 0.2s' }}>
                      <User size={16} color="var(--text-muted)" />
                      <input
                        type="text"
                        required
                        placeholder="Enter patient's name"
                        value={patientForm.fullName}
                        onChange={(e) => setPatientForm({ ...patientForm, fullName: e.target.value })}
                        style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', marginLeft: '10px', fontSize: '0.85rem', color: 'var(--text-main)' }}
                      />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-main)', marginBottom: '4px', display: 'block' }}>Phone Number</label>
                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0 12px', height: '42px', backgroundColor: '#fff' }}>
                      <Phone size={16} color="var(--text-muted)" />
                      <input
                        type="tel"
                        required
                        placeholder="10-digit mobile"
                        value={patientForm.phone}
                        onChange={(e) => setPatientForm({ ...patientForm, phone: e.target.value })}
                        style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', marginLeft: '10px', fontSize: '0.85rem', color: 'var(--text-main)' }}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-main)', marginBottom: '4px', display: 'block' }}>Email Address</label>
                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0 12px', height: '42px', backgroundColor: '#fff' }}>
                      <Mail size={16} color="var(--text-muted)" />
                      <input
                        type="email"
                        placeholder="e.g. patient@email.com"
                        value={patientForm.email}
                        onChange={(e) => setPatientForm({ ...patientForm, email: e.target.value })}
                        style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', marginLeft: '10px', fontSize: '0.85rem', color: 'var(--text-main)' }}
                      />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-main)', marginBottom: '4px', display: 'block' }}>Marketing Source</label>
                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0 12px', height: '42px', backgroundColor: '#fff' }}>
                      <Megaphone size={16} color="var(--text-muted)" />
                      <CustomSelect
                        value={patientForm.source}
                        onChange={(val) => setPatientForm({ ...patientForm, source: val })}
                        placeholder="Select source"
                        options={[
                          { value: 'Instagram', label: 'Instagram' },
                          { value: 'Facebook', label: 'Facebook' },
                          { value: 'Website', label: 'Website' },
                          { value: 'Google', label: 'Google' },
                          { value: 'Practo', label: 'Practo' },
                          { value: 'Referral', label: 'Referral' },
                          { value: 'Youtube', label: 'Youtube' },
                          { value: 'Walk-in', label: 'Walk-in' }
                        ]}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-main)', marginBottom: '4px', display: 'block' }}>Mode of Consultation</label>
                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0 12px', height: '42px', backgroundColor: '#fff' }}>
                      <Stethoscope size={16} color="var(--text-muted)" />
                      <CustomSelect
                        value={patientForm.modeOfConsultation}
                        onChange={(val) => setPatientForm({ ...patientForm, modeOfConsultation: val })}
                        placeholder="Select mode"
                        options={[
                          { value: 'In-Clinic', label: 'In-Clinic' },
                          { value: 'Online', label: 'Online' }
                        ]}
                      />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-main)', marginBottom: '4px', display: 'block' }}>Subject / Main Complaint</label>
                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0 12px', height: '42px', backgroundColor: '#fff' }}>
                      <BookOpen size={16} color="var(--text-muted)" />
                      <input
                        type="text"
                        placeholder="e.g., Sinusitis / Urticaria / Hairfall"
                        value={patientForm.subject}
                        onChange={(e) => setPatientForm({ ...patientForm, subject: e.target.value })}
                        style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', marginLeft: '10px', fontSize: '0.85rem', color: 'var(--text-main)' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div style={{ height: '1px', backgroundColor: 'var(--border-color)', margin: '24px 0' }} />

                {/* Appointment Details Section */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <Calendar size={18} color="var(--primary-color)" />
                  <span style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-main)' }}>Appointment Details</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-main)', marginBottom: '4px', display: 'block' }}>Select Doctor</label>
                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0 12px', height: '42px', backgroundColor: '#fff' }}>
                      <User size={16} color="var(--text-muted)" />
                      <CustomSelect
                        value={patientForm.doctor}
                        placeholder="-- Choose Doctor --"
                        onChange={(docName) => {
                          const docObj = doctors.find(d => d.name === docName);
                          const branches = (docObj && docObj.timings) ? docObj.timings.map(t => t.branch) : getDoctorBranches(docName);
                          const userBranch = branches.find(b => {
                            if (!userData?.branchId) return false;
                            const normB = normalizeBranch(b);
                            const normUserId = normalizeBranch(userData.branchId);
                            const normUserName = normalizeBranch(userData.branchName);
                            return normB === normUserId || normB === normUserName;
                          }) || branches[0] || '';

                          setPatientForm({
                            ...patientForm,
                            doctor: docName,
                            branch: userBranch,
                            appointmentTime: '' // Reset slot
                          });
                        }}
                        options={doctors
                          .filter(d => {
                            if (!userData?.branchId) return true;
                            const doctorBranches = d.timings ? d.timings.map(t => t.branch) : getDoctorBranches(d.name);
                            const normUserId = normalizeBranch(userData.branchId);
                            const normUserName = normalizeBranch(userData.branchName);
                            return doctorBranches.some(b => {
                              const normB = normalizeBranch(b);
                              return normB === normUserId || normB === normUserName;
                            });
                          })
                          .map(d => ({ value: d.name, label: `${d.name} (${d.specialty || 'Physician'})` }))
                        }
                      />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-main)', marginBottom: '4px', display: 'block' }}>Select Branch</label>
                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0 12px', height: '42px', backgroundColor: (!patientForm.doctor || !!userData?.branchId) ? '#f8fafc' : '#fff' }}>
                      <Building2 size={16} color="var(--text-muted)" />
                      <CustomSelect
                        value={patientForm.branch}
                        disabled={!patientForm.doctor || !!userData?.branchId}
                        placeholder={!patientForm.doctor ? "-- Select Doctor First --" : "-- Choose Branch --"}
                        onChange={(val) => setPatientForm({ ...patientForm, branch: val, appointmentTime: '' })}
                        options={(() => {
                          if (!patientForm.doctor) return [];
                          const docObj = doctors.find(d => d.name === patientForm.doctor);
                          const branches = (docObj && docObj.timings) ? docObj.timings.map(t => t.branch) : getDoctorBranches(patientForm.doctor);
                          return branches
                            .filter(b => {
                              if (!userData?.branchId) return true;
                              const normB = normalizeBranch(b);
                              const normUserId = normalizeBranch(userData.branchId);
                              const normUserName = normalizeBranch(userData.branchName);
                              return normB === normUserId || normB === normUserName;
                            })
                            .map(b => ({ value: b, label: b }));
                        })()}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <div className="form-group" style={{ marginBottom: '16px', maxWidth: '350px' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-main)', marginBottom: '4px', display: 'block' }}>Appointment Date</label>
                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0 12px', height: '42px', backgroundColor: '#fff' }}>
                      <CalendarClock size={16} color="var(--text-muted)" />
                      <input
                        type="date"
                        required
                        value={patientForm.appointmentDate}
                        onChange={(e) => setPatientForm({ ...patientForm, appointmentDate: e.target.value, appointmentTime: '' })}
                        style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', marginLeft: '10px', fontSize: '0.85rem', color: 'var(--text-main)' }}
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-main)', marginBottom: '8px', display: 'block' }}>Available Slots / Time</label>
                    {!patientForm.doctor || !patientForm.branch || !patientForm.appointmentDate ? (
                      <div style={{ padding: '12px', backgroundColor: '#f8fafc', borderRadius: '8px', color: 'var(--text-muted)', fontSize: '0.85rem', border: '1px solid var(--border-color)' }}>
                        Please select doctor, branch, and date to view slots.
                      </div>
                    ) : fetchingSlots ? (
                      <div style={{ padding: '12px', color: 'var(--primary-color)', fontSize: '0.85rem' }}>Loading slots...</div>
                    ) : availableSlots.length === 0 ? (
                      <div style={{ padding: '12px', backgroundColor: '#fef2f2', color: '#ef4444', borderRadius: '8px', fontSize: '0.85rem', border: '1px solid #fecaca' }}>No slots available on this date.</div>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {availableSlots.map((slot, idx) => (
                          <div
                            key={idx}
                            onClick={() => slot.isAvailable && setPatientForm({ ...patientForm, appointmentTime: slot.time })}
                            style={{
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: patientForm.appointmentTime === slot.time
                                ? '1px solid var(--primary-color)'
                                : `1px solid ${slot.isAvailable ? 'var(--border-color)' : '#f1f5f9'}`,
                              backgroundColor: patientForm.appointmentTime === slot.time
                                ? 'var(--primary-color)'
                                : slot.isAvailable ? '#fff' : '#f8fafc',
                              color: patientForm.appointmentTime === slot.time
                                ? '#fff'
                                : slot.isAvailable ? 'var(--text-main)' : '#cbd5e1',
                              cursor: slot.isAvailable ? 'pointer' : 'not-allowed',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              minWidth: '80px',
                              transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => { if (slot.isAvailable && patientForm.appointmentTime !== slot.time) e.currentTarget.style.borderColor = 'var(--primary-color)' }}
                            onMouseLeave={(e) => { if (slot.isAvailable && patientForm.appointmentTime !== slot.time) e.currentTarget.style.borderColor = 'var(--border-color)' }}
                          >
                            <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>{slot.time}</span>
                            <span style={{ fontSize: '0.65rem', marginTop: '2px', opacity: 0.9 }}>
                              {slot.isAvailable ? `${slot.sessionsLeft} left` : 'Full'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Divider */}
                <div style={{ height: '1px', backgroundColor: 'var(--border-color)', margin: '24px 0 20px 0' }} />

                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setPatientForm({
                      fullName: '', phone: '', email: '', source: 'Instagram', modeOfConsultation: 'In-Clinic', subject: '', doctor: '', branch: '', appointmentDate: '', appointmentTime: ''
                    })}
                    style={{ border: '1px solid var(--border-color)', backgroundColor: '#fff', color: 'var(--text-main)', padding: '0 24px', height: '42px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600', cursor: 'pointer', transition: 'background-color 0.2s', fontSize: '0.85rem' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#fff'}
                  >
                    <RefreshCw size={16} color="var(--text-muted)" />
                    Reset
                  </button>

                  <button
                    type="submit"
                    style={{ flex: 1, backgroundColor: 'var(--primary-color)', color: '#fff', border: 'none', height: '42px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontWeight: '600', fontSize: '0.9rem', cursor: 'pointer', transition: 'opacity 0.2s, transform 0.1s' }}
                    onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
                    onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                    onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.99)'}
                    onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <CalendarPlus size={18} />
                    Book Appointment & Add to Queue
                  </button>
                </div>

              </form>
            </div>
          </div>
        )}

        {/* MEDICINE REQUESTS VIEW */}
        {activeTab === 'requests' && (
          <div className="fade-in">
            {!selectedRequest ? (
              <>
                <h2>Patient Medicine Requests</h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Process requested medicine forms and print letterheads</p>

                <div className="table-container glass-panel">
                  <table>
                    <thead>
                      <tr>
                        <th>Patient Name</th>
                        <th>Contact</th>
                        <th>Condition</th>
                        <th>Doctor</th>
                        <th>Branch</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {medRequests.filter(r => matchBranch(r)).length === 0 ? (
                        <tr>
                          <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No requests received.</td>
                        </tr>
                      ) : (
                        medRequests
                          .filter(r => matchBranch(r))
                          .map(r => (
                            <tr key={r.id}>
                              <td style={{ fontWeight: '600' }}>{r.patientName}</td>
                              <td>{r.phone}</td>
                              <td>{r.subject || 'N/A'}</td>
                              <td>{r.doctorName}</td>
                              <td>{r.branchName}</td>
                              <td>
                                <span className={`badge ${r.status === 'completed' ? 'badge-primary' : 'badge-secondary'}`}>
                                  {(r.status || 'pending').toUpperCase()}
                                </span>
                              </td>
                              <td>
                                <button onClick={() => openRequestEditor(r)} className="btn-secondary" style={{ padding: '4px 10px' }}>
                                  {r.status === 'completed' ? 'View/Edit' : 'Process Form'}
                                </button>
                              </td>
                            </tr>
                          ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
                {/* Editor Panel */}
                <div>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '20px' }}>
                    <button onClick={() => setSelectedRequest(null)} className="btn-secondary" style={{ padding: '6px 12px' }}>Back</button>
                    <h2>Medicine Form Editor</h2>
                  </div>

                  <div className="glass-panel" style={{ padding: '24px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                      <div className="form-group">
                        <label className="form-label">Salutation</label>
                        <select className="glass-input" value={editorData.gender} onChange={e => setEditorData({ ...editorData, gender: e.target.value })}>
                          <option value="Mr.">Mr.</option>
                          <option value="Mrs.">Mrs.</option>
                          <option value="Ms.">Ms.</option>
                          <option value="Master">Master</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Patient Name</label>
                        <input type="text" className="glass-input" value={editorData.patientName} onChange={e => setEditorData({ ...editorData, patientName: e.target.value })} />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                      <div className="form-group">
                        <label className="form-label">Age</label>
                        <input type="number" className="glass-input" value={editorData.age} onChange={e => setEditorData({ ...editorData, age: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Form Date</label>
                        <input type="text" className="glass-input" value={editorData.formDate} onChange={e => setEditorData({ ...editorData, formDate: e.target.value })} />
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: '12px' }}>
                      <label className="form-label">Condition / Subject</label>
                      <input type="text" className="glass-input" value={editorData.subject} onChange={e => setEditorData({ ...editorData, subject: e.target.value })} />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                      <div className="form-group">
                        <label className="form-label">Duration (Months)</label>
                        <input type="number" className="glass-input" value={editorData.duration} onChange={e => setEditorData({ ...editorData, duration: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Amount Paid (₹)</label>
                        <input type="number" className="glass-input" value={editorData.amountPaid} onChange={e => setEditorData({ ...editorData, amountPaid: e.target.value })} />
                      </div>
                    </div>

                    {/* Medicines list */}
                    <div style={{ marginBottom: '20px' }}>
                      <label className="form-label" style={{ fontWeight: 'bold' }}>Prescribed Medicines</label>
                      {editorData.medicines.map((m, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: '10px', marginBottom: '8px' }}>
                          <input type="text" className="glass-input" style={{ flex: 1 }} placeholder="Medicine name" value={m.name} onChange={e => updateMedicineRow(idx, 'name', e.target.value)} />
                          <input type="text" className="glass-input" style={{ flex: 1.2 }} placeholder="Timing" value={m.timing} onChange={e => updateMedicineRow(idx, 'timing', e.target.value)} />
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: '16px' }}>
                      <button onClick={handleDownloadPDF} className="btn-secondary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                        <Download size={16} /> Print/Download PDF
                      </button>
                      <button onClick={sendMedicineForm} className="btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                        <Send size={16} /> Send to Patient
                      </button>
                    </div>
                  </div>
                </div>

                {/* Letterhead Preview Panel */}
                <div style={{ background: '#fff', border: '1px solid #ddd', borderRadius: '12px', padding: '30px', color: '#000', fontFamily: 'Arial, sans-serif' }}>
                  <div style={{ border: '2px solid #298FCA', minHeight: '600px', paddingBottom: '80px', position: 'relative' }}>
                    <div style={{ background: 'linear-gradient(135deg, #298FCA 0%, #1a6fa0 100%)', padding: '14px 20px', display: 'flex', justifycontent: 'space-between', alignItems: 'center', color: '#fff' }}>
                      <div>
                        <div style={{ fontSize: '20px', fontWeight: '900', letterSpacing: '1px' }}>SPIRITUAL</div>
                        <div style={{ fontSize: '8px', color: '#d0eeff' }}>WWW.SPIRITUALHOMEO.COM</div>
                      </div>
                      <img src={`data:image/png;base64,${APP_ICON_BASE64}`} style={{ height: '35px', width: '35px', borderRadius: '4px' }} />
                    </div>
                    <div style={{ height: '5px', background: '#ACCF37' }}></div>

                    <div style={{ padding: '14px 30px', display: 'flex', justifycontent: 'space-between', fontSize: '10px', color: '#333' }}>
                      <div>DATE: {editorData.formDate}</div>
                      <div>support@spiritualhomeo.com</div>
                    </div>
                    <div style={{ height: '1px', background: '#e0e0e0', margin: '0 30px' }}></div>

                    <div style={{ textAlign: 'center', fontSize: '13px', fontWeight: '900', letterSpacing: '1px', padding: '18px 30px 20px' }}>
                      TO WHOM SO EVER IT MAY CONCERN
                    </div>

                    <div style={{ padding: '0 30px', fontSize: '12px', color: '#222', lineheight: '1.6' }}>
                      <p>This is to certify that <span style={{ color: '#298FCA', fontWeight: 'bold' }}>{editorData.gender} {editorData.patientName.toUpperCase() || '______'}</span> aged about <strong>{editorData.age || '__'} Years</strong>, has been under our treatment at <strong>Spiritual Homeopathy</strong> for the management of <strong>{(editorData.subject || '__________').toUpperCase()}</strong>.</p>
                      <p>He/She needed to take homeopathy medicine for <strong>{editorData.duration} Months</strong>. We recommended that {editorData.gender} {editorData.patientName} continues to follow the medications.</p>
                    </div>

                    <div style={{ margin: '14px 30px', border: '1px solid #e0e0e0', borderRadius: '6px' }}>
                      <div style={{ background: '#f8fafc', padding: '6px 10px', fontSize: '10px', fontWeight: 'bold', color: '#298FCA', borderBottom: '1px solid #e0e0e0' }}>PRESCRIBED MEDICINES</div>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
                        <tbody>
                          {editorData.medicines.map((m, i) => (
                            <tr key={i}>
                              <td style={{ padding: '5px 10px', borderBottom: '1px solid #f0f0f0', fontWeight: 'bold' }}>{m.name || '---'}</td>
                              <td style={{ padding: '5px 10px', borderBottom: '1px solid #f0f0f0', color: '#666' }}>--- {m.timing || '---'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div style={{ textAlign: 'center', position: 'absolute', bottom: '40px', left: '0', right: '0', fontSize: '9px', color: '#666', padding: '0 30px' }}>
                      <p style={{ fontStyle: 'italic' }}>This is a computer-generated document and does not require a physical signature.</p>
                      <p style={{ marginTop: '2px' }}>Spiritual Homeopathy · KPHB</p>
                    </div>

                    <div style={{ background: 'linear-gradient(135deg, #298FCA 0%, #1a6fa0 100%)', color: '#fff', padding: '8px 20px', position: 'absolute', bottom: '0', left: '0', right: '0', display: 'flex', justifycontent: 'space-between', fontSize: '9px' }}>
                      <div>☎ 9030 176 176</div>
                      <div>KPHB, Hyderabad, TS</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* BILLING / PAYMENTS VIEW */}
        {activeTab === 'billing' && (
          <div className="fade-in">
            <h2>Billing & Payment Collection</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Collect consultation and medication fees from checked-in patients</p>

            <div className="table-container glass-panel">
              <table>
                <thead>
                  <tr>
                    <th>Patient Name</th>
                    <th>Contact</th>
                    <th>Doctor</th>
                    <th>Fee Requested</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.filter(b => matchBranch(b)).length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No pending bills.</td>
                    </tr>
                  ) : (
                    bills
                      .filter(b => matchBranch(b))
                      .map(b => (
                        <tr key={b.id}>
                          <td style={{ fontWeight: '600' }}>{b.fullName}</td>
                          <td>{b.phone}</td>
                          <td>{b.doctor || 'General Doctor'}</td>
                          <td style={{ fontWeight: 'bold', color: 'var(--primary-color)' }}>₹{b.paymentAmount || b.requestedAmount || b.amountRequested || b.consultationFee || 600}</td>
                          <td>
                            <button onClick={() => { setSelectedBill({ ...b, source: 'patients' }); setShowPayModal(true); }} className="btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                              Collect Payment
                            </button>
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>

            {/* ADMIN REVENUE SECTION */}
            {(userData?.role === 'admin' || userData?.role === 'superadmin') && (
              <div style={{ marginTop: '40px', borderTop: '1px solid var(--border-color)', paddingTop: '30px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>Revenue Dashboard</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '4px 0 0 0' }}>Monitor total collections and doctor-wise splits</p>
                  </div>

                  {/* Doctor Wise Filter */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Filter by Doctor:</span>
                    <select
                      value={revenueDoctorFilter}
                      onChange={(e) => setRevenueDoctorFilter(e.target.value)}
                      className="glass-input"
                      style={{ padding: '6px 12px', fontSize: '13px', minWidth: '180px', borderRadius: '8px' }}
                    >
                      <option value="all">All Doctors</option>
                      {Array.from(new Set(transactions.map(tx => tx.doctor || 'General Doctor'))).map(docName => (
                        <option key={docName} value={docName}>{docName}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* KPI/Stats Cards for Revenue */}
                {(() => {
                  const filteredTxs = transactions.filter(tx => revenueDoctorFilter === 'all' || (tx.doctor || 'General Doctor') === revenueDoctorFilter);
                  const totalRevenue = filteredTxs.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
                  const cashRevenue = filteredTxs.filter(tx => tx.method === 'cash').reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
                  const upiRevenue = filteredTxs.filter(tx => tx.method === 'upi' || tx.method === 'online').reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

                  return (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                        <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid #10b981', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Total Revenue</span>
                          <span style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10b981' }}>₹{totalRevenue.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid #3b82f6', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Cash Collections</span>
                          <span style={{ fontSize: '1.8rem', fontWeight: 800, color: '#3b82f6' }}>₹{cashRevenue.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid #8b5cf6', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>UPI / Online Collections</span>
                          <span style={{ fontSize: '1.8rem', fontWeight: 800, color: '#8b5cf6' }}>₹{upiRevenue.toLocaleString('en-IN')}</span>
                        </div>
                      </div>

                      {/* Doctor-wise Summary Split (Visible when showing all doctors) */}
                      {revenueDoctorFilter === 'all' && (
                        <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px' }}>
                          <h4 style={{ margin: '0 0 16px 0', fontSize: '0.95rem', fontWeight: 600, color: 'var(--primary-color)' }}>Doctor-wise Revenue Breakdown</h4>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
                            {Array.from(new Set(transactions.map(tx => tx.doctor || 'General Doctor'))).map(docName => {
                              const docAmt = transactions.filter(tx => (tx.doctor || 'General Doctor') === docName).reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
                              return (
                                <div key={docName} style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text-main)' }}>{docName}</span>
                                  <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--primary-color)' }}>₹{docAmt.toLocaleString('en-IN')}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Transactions History Table */}
                      <div className="table-container glass-panel" style={{ marginTop: '20px' }}>
                        <h4 style={{ padding: '16px 20px', margin: 0, borderBottom: '1px solid var(--border-color)', fontSize: '0.95rem', fontWeight: 600 }}>Payment Collections Log</h4>
                        <div style={{ overflowX: 'auto' }}>
                          <table>
                            <thead>
                              <tr>
                                <th>Date & Time</th>
                                <th>Patient Name</th>
                                <th>Doctor</th>
                                <th>Branch</th>
                                <th>Method</th>
                                <th>Amount</th>
                                <th>Reference ID</th>
                              </tr>
                            </thead>
                            <tbody>
                              {filteredTxs.length === 0 ? (
                                <tr>
                                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px' }}>No transaction records found.</td>
                                </tr>
                              ) : (
                                filteredTxs.map(tx => {
                                  const txDate = tx.timestamp?.seconds ? new Date(tx.timestamp.seconds * 1000) : new Date();
                                  return (
                                    <tr key={tx.id}>
                                      <td style={{ fontSize: '12px' }}>{txDate.toLocaleDateString('en-GB')} {txDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</td>
                                      <td style={{ fontWeight: '600' }}>{tx.patientName}</td>
                                      <td>{tx.doctor || 'General Doctor'}</td>
                                      <td>{tx.branchName || 'N/A'}</td>
                                      <td>
                                        <span className="badge" style={{
                                          background: tx.method === 'cash' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(139, 92, 246, 0.15)',
                                          color: tx.method === 'cash' ? '#3b82f6' : '#8b5cf6',
                                          border: tx.method === 'cash' ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid rgba(139, 92, 246, 0.3)',
                                          padding: '2px 8px',
                                          borderRadius: '8px',
                                          fontSize: '11px',
                                          fontWeight: '700'
                                        }}>
                                          {tx.method.toUpperCase()}
                                        </span>
                                      </td>
                                      <td style={{ fontWeight: 'bold', color: 'var(--primary-color)' }}>₹{Number(tx.amount || 0).toLocaleString('en-IN')}</td>
                                      <td style={{ fontFamily: 'monospace', fontSize: '11px', color: 'var(--text-muted)' }}>{tx.paymentId || 'N/A'}</td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* PACKAGE MEMBERS VIEW */}
        {activeTab === 'packages' && (
          <PackageMembers />
        )}

        {/* SHIPROCKET SHIPPING VIEW */}
        {activeTab === 'shipping' && (
          <ShippingForm />
        )}

        {/* PRODUCTS BILLING VIEW */}
        {activeTab === 'products-billing' && (
          <RewardPointClaim />
        )}

        {/* FOLLOW UPS VIEW */}
        {activeTab === 'followups' && (() => {
          const localToday = new Date();
          const yyyy = localToday.getFullYear();
          const mm = String(localToday.getMonth() + 1).padStart(2, '0');
          const dd = String(localToday.getDate()).padStart(2, '0');
          const todayStr = `${yyyy}-${mm}-${dd}`;

          const tomorrowObj = new Date(localToday.getTime() + 24 * 60 * 60 * 1000);
          const tomorrowYYYY = tomorrowObj.getFullYear();
          const tomorrowMM = String(tomorrowObj.getMonth() + 1).padStart(2, '0');
          const tomorrowDD = String(tomorrowObj.getDate()).padStart(2, '0');
          const tomorrowStr = `${tomorrowYYYY}-${tomorrowMM}-${tomorrowDD}`;

          const filteredFollowups = followups.filter(f => {
            if (!matchBranch(f)) return false;

            if (followupDateFilter === 'all') return true;

            const fDate = normalizeDateToYYYYMMDD(f.followUpDate);
            if (!fDate) return false;

            if (followupDateFilter === 'today') {
              return fDate === todayStr;
            } else if (followupDateFilter === 'tomorrow') {
              return fDate === tomorrowStr;
            } else if (followupDateFilter === 'custom') {
              return fDate === followupCustomDate;
            } else if (followupDateFilter === 'last_month') {
              const firstOfLastMonth = new Date(localToday.getFullYear(), localToday.getMonth() - 1, 1);
              const lastOfLastMonth = new Date(localToday.getFullYear(), localToday.getMonth(), 0, 23, 59, 59);
              const fTime = new Date(fDate + 'T00:00:00').getTime();
              return fTime >= firstOfLastMonth.getTime() && fTime <= lastOfLastMonth.getTime();
            } else if (followupDateFilter === 'last_2_months') {
              const limitDate = new Date(localToday);
              limitDate.setMonth(limitDate.getMonth() - 2);
              const fTime = new Date(fDate + 'T00:00:00').getTime();
              return fTime >= limitDate.getTime() && fTime <= localToday.getTime() + 24 * 60 * 60 * 1000;
            } else if (followupDateFilter === 'last_4_months') {
              const limitDate = new Date(localToday);
              limitDate.setMonth(limitDate.getMonth() - 4);
              const fTime = new Date(fDate + 'T00:00:00').getTime();
              return fTime >= limitDate.getTime() && fTime <= localToday.getTime() + 24 * 60 * 60 * 1000;
            } else if (followupDateFilter === 'upcoming_month') {
              const firstOfNextMonth = new Date(localToday.getFullYear(), localToday.getMonth() + 1, 1);
              const lastOfNextMonth = new Date(localToday.getFullYear(), localToday.getMonth() + 2, 0, 23, 59, 59);
              const fTime = new Date(fDate + 'T00:00:00').getTime();
              return fTime >= firstOfNextMonth.getTime() && fTime <= lastOfNextMonth.getTime();
            } else if (followupDateFilter === 'select_month') {
              return fDate.startsWith(selectedMonthWeb);
            }
            return true;
          });

          // Sort followups chronologically
          filteredFollowups.sort((a, b) => {
            const dateA = normalizeDateToYYYYMMDD(a.followUpDate) || '';
            const dateB = normalizeDateToYYYYMMDD(b.followUpDate) || '';
            return dateA.localeCompare(dateB);
          });

          return (
            <div className="fade-in">
              <div className="flex-between" style={{ marginBottom: '24px' }}>
                <div>
                  <h2>Patient Follow-ups Due</h2>
                  <p style={{ color: 'var(--text-muted)' }}>Track patients scheduled for their next consultation visit</p>
                </div>
              </div>

              {/* Interactive Date Filter Bar */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => setFollowupDateFilter('all')}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontWeight: '600',
                      fontSize: '13px',
                      background: followupDateFilter === 'all' ? 'var(--primary-color)' : 'rgba(255,255,255,0.05)',
                      color: followupDateFilter === 'all' ? '#fff' : 'var(--text-main)',
                      border: followupDateFilter === 'all' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                      cursor: 'pointer'
                    }}
                  >
                    All Follow-ups
                  </button>
                  <button
                    onClick={() => setFollowupDateFilter('today')}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontWeight: '600',
                      fontSize: '13px',
                      background: followupDateFilter === 'today' ? 'var(--primary-color)' : 'rgba(255,255,255,0.05)',
                      color: followupDateFilter === 'today' ? '#fff' : 'var(--text-main)',
                      border: followupDateFilter === 'today' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                      cursor: 'pointer'
                    }}
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setFollowupDateFilter('tomorrow')}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontWeight: '600',
                      fontSize: '13px',
                      background: followupDateFilter === 'tomorrow' ? 'var(--primary-color)' : 'rgba(255,255,255,0.05)',
                      color: followupDateFilter === 'tomorrow' ? '#fff' : 'var(--text-main)',
                      border: followupDateFilter === 'tomorrow' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                      cursor: 'pointer'
                    }}
                  >
                    Tomorrow
                  </button>
                  <button
                    onClick={() => setFollowupDateFilter('last_month')}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontWeight: '600',
                      fontSize: '13px',
                      background: followupDateFilter === 'last_month' ? 'var(--primary-color)' : 'rgba(255,255,255,0.05)',
                      color: followupDateFilter === 'last_month' ? '#fff' : 'var(--text-main)',
                      border: followupDateFilter === 'last_month' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                      cursor: 'pointer'
                    }}
                  >
                    Last Month
                  </button>
                  <button
                    onClick={() => setFollowupDateFilter('last_2_months')}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontWeight: '600',
                      fontSize: '13px',
                      background: followupDateFilter === 'last_2_months' ? 'var(--primary-color)' : 'rgba(255,255,255,0.05)',
                      color: followupDateFilter === 'last_2_months' ? '#fff' : 'var(--text-main)',
                      border: followupDateFilter === 'last_2_months' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                      cursor: 'pointer'
                    }}
                  >
                    Last 2 Months
                  </button>
                  <button
                    onClick={() => setFollowupDateFilter('last_4_months')}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontWeight: '600',
                      fontSize: '13px',
                      background: followupDateFilter === 'last_4_months' ? 'var(--primary-color)' : 'rgba(255,255,255,0.05)',
                      color: followupDateFilter === 'last_4_months' ? '#fff' : 'var(--text-main)',
                      border: followupDateFilter === 'last_4_months' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                      cursor: 'pointer'
                    }}
                  >
                    Last 4 Months
                  </button>
                  <button
                    onClick={() => setFollowupDateFilter('upcoming_month')}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontWeight: '600',
                      fontSize: '13px',
                      background: followupDateFilter === 'upcoming_month' ? 'var(--primary-color)' : 'rgba(255,255,255,0.05)',
                      color: followupDateFilter === 'upcoming_month' ? '#fff' : 'var(--text-main)',
                      border: followupDateFilter === 'upcoming_month' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                      cursor: 'pointer'
                    }}
                  >
                    Upcoming Month
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text-muted)' }}>Select Month:</span>
                    <select
                      value={followupDateFilter === 'select_month' ? selectedMonthWeb : ''}
                      onChange={(e) => {
                        setSelectedMonthWeb(e.target.value);
                        setFollowupDateFilter('select_month');
                      }}
                      className="glass-input"
                      style={{
                        padding: '6px 12px',
                        fontSize: '13px',
                        borderRadius: '6px',
                        background: 'rgba(255,255,255,0.05)',
                        color: 'var(--text-main)',
                        border: followupDateFilter === 'select_month' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                        cursor: 'pointer',
                        outline: 'none'
                      }}
                    >
                      <option value="" disabled style={{ background: 'var(--bg-main)' }}>Choose Month</option>
                      {getMonthOptionsWeb().map(opt => (
                        <option key={opt.value} value={opt.value} style={{ background: 'var(--bg-main)' }}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text-muted)' }}>Custom Date:</span>
                    <input
                      type="date"
                      value={followupCustomDate}
                      onChange={(e) => {
                        setFollowupCustomDate(e.target.value);
                        setFollowupDateFilter('custom');
                      }}
                      className="glass-input"
                      style={{
                        padding: '6px 12px',
                        fontSize: '13px',
                        width: '160px',
                        border: followupDateFilter === 'custom' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="table-container glass-panel">
                <table>
                  <thead>
                    <tr>
                      <th>Patient Name</th>
                      <th>Contact</th>
                      <th>Doctor</th>
                      <th>Branch</th>
                      <th>Follow-up Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFollowups.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>
                          No follow-ups due matching the selected filters.
                        </td>
                      </tr>
                    ) : (
                      filteredFollowups.map(f => (
                        <tr key={f.id}>
                          <td style={{ fontWeight: '600' }}>{f.fullName}</td>
                          <td>{f.phone}</td>
                          <td>{f.doctor}</td>
                          <td>{f.branchName}</td>
                          <td style={{ color: 'var(--secondary)', fontWeight: 'bold' }}>
                            {(() => {
                              const dObj = new Date(f.followUpDate);
                              return isNaN(dObj.getTime()) ? f.followUpDate : `${String(dObj.getDate()).padStart(2, '0')}/${String(dObj.getMonth() + 1).padStart(2, '0')}/${dObj.getFullYear()}`;
                            })()} ({f.followUpInterval || '15 days'})
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {/* Pay Modal */}
        {showPayModal && selectedBill && (
          <div className="modal-backdrop" style={{
            display: 'flex',
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            zIndex: 1000,
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px'
          }}>
            <div className="glass-panel fade-in" style={{ width: '100%', maxWidth: '400px', padding: '30px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3>Collect Fee</h3>
                <button onClick={() => { stopQrPolling(); setShowPayModal(false); setSelectedBill(null); }} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={20} /></button>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.05)', padding: '16px', borderRadius: '8px', marginBottom: '20px' }}>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Patient Name</div>
                <div style={{ fontSize: '16px', fontWeight: 'bold', margin: '4px 0 10px 0' }}>{selectedBill.fullName}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>Amount Due (₹)</div>
                <input
                  type="number"
                  className="glass-input"
                  style={{ fontSize: '18px', fontWeight: '800', color: 'var(--primary-color)', width: '100%' }}
                  value={customFeeAmount}
                  onChange={(e) => {
                    stopQrPolling();
                    setCustomFeeAmount(e.target.value);
                  }}
                />
              </div>

              <form onSubmit={(e) => {
                e.preventDefault();
                if (paymentDetails.method === 'app') {
                  handleSendFeeToPatient();
                } else {
                  handleCollectPayment(e);
                }
              }}>
                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <select
                    className="glass-input"
                    value={paymentDetails.method}
                    onChange={e => {
                      stopQrPolling();
                      setPaymentDetails({ ...paymentDetails, method: e.target.value });
                    }}
                  >
                    <option value="cash">Cash</option>
                    <option value="razorpay_checkout">Razorpay Checkout (Card/Netbanking/UPI)</option>
                    <option value="razorpay_qr">Razorpay UPI QR Code</option>
                    <option value="upi">Manual UPI / QR Scanner</option>
                    <option value="split">Split Payment (Cash + UPI)</option>
                    {selectedBill.source === 'appointments' && (
                      <option value="app">Send Payment Prompt to Patient App</option>
                    )}
                  </select>
                </div>

                {paymentDetails.method === 'app' && (
                  <div className="fade-in" style={{ marginTop: '16px' }}>
                    <div style={{ background: 'rgba(37, 142, 200, 0.1)', border: '1px solid rgba(37, 142, 200, 0.2)', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
                      <div style={{ fontSize: '13px', color: 'var(--primary-color)', fontWeight: '700', marginBottom: '6px' }}>App Booking Flow</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                        Click below to notify the patient to pay <strong>₹{customFeeAmount}</strong> via the Patient App. The patient will receive a push notification instantly and can pay via Razorpay.
                      </div>
                    </div>
                  </div>
                )}

                {paymentDetails.method === 'split' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' }}>
                    <div className="form-group">
                      <label className="form-label">Cash collected (₹)</label>
                      <input
                        type="number"
                        required
                        className="glass-input"
                        value={paymentDetails.cashAmount}
                        onChange={e => {
                          const cash = e.target.value;
                          const upi = Math.max(0, Number(customFeeAmount) - Number(cash));
                          setPaymentDetails({ ...paymentDetails, cashAmount: cash, upiAmount: upi > 0 ? String(upi) : '' });
                        }}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">UPI collected (₹)</label>
                      <input
                        type="number"
                        required
                        className="glass-input"
                        value={paymentDetails.upiAmount}
                        onChange={e => {
                          const upi = e.target.value;
                          const cash = Math.max(0, Number(customFeeAmount) - Number(upi));
                          setPaymentDetails({ ...paymentDetails, upiAmount: upi, cashAmount: cash > 0 ? String(cash) : '' });
                        }}
                      />
                    </div>
                  </div>
                )}

                {paymentDetails.method === 'razorpay_qr' && (
                  <div style={{ marginTop: '16px', textAlign: 'center', background: 'rgba(255,255,255,0.05)', padding: '16px', borderRadius: '12px' }}>
                    {!razorpayQrCode ? (
                      <button
                        type="button"
                        onClick={generateRazorpayQR}
                        className="btn-primary"
                        disabled={loadingQr}
                        style={{ width: '100%', padding: '10px', fontSize: '13px' }}
                      >
                        {loadingQr ? 'Generating QR Code...' : '⚡ Generate UPI QR Code'}
                      </button>
                    ) : (
                      <div>
                        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Scan the QR code below to pay</p>
                        <img
                          src={razorpayQrCode.image_url}
                          alt="UPI QR Code"
                          style={{ width: '180px', height: '180px', margin: '8px auto', display: 'block', borderRadius: '8px', border: '5px solid #fff' }}
                        />
                        <p style={{ fontSize: '11px', color: '#60a5fa', margin: '8px 0' }}>
                          ⏳ Waiting for payment confirmation...
                        </p>
                        <button
                          type="button"
                          onClick={stopQrPolling}
                          className="btn-secondary"
                          style={{ width: '100%', marginTop: '8px', fontSize: '12px', borderColor: 'var(--danger)', color: 'var(--danger)' }}
                        >
                          Cancel QR Payment
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {paymentDetails.method !== 'razorpay_qr' && (
                  <button type="submit" className="btn-primary" disabled={processingRzp} style={{ width: '100%', marginTop: '20px' }}>
                    {paymentDetails.method === 'razorpay_checkout'
                      ? (processingRzp ? 'Opening Checkout...' : '⚡ Launch Razorpay Checkout')
                      : paymentDetails.method === 'app'
                        ? 'Send Prompt to Patient App'
                        : 'Mark Bill as Paid'}
                  </button>
                )}
              </form>
            </div>
          </div>
        )}

        {/* Patient File Modal */}
        {showPatientFileModal && selectedPatientFile && (
          <div className="modal-backdrop" style={{
            display: 'flex',
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            zIndex: 1000,
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px'
          }}>
            <div className="glass-panel fade-in" style={{ width: '100%', maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto', padding: '30px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '14px' }}>
                <h3 style={{ margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <User size={20} color="var(--primary-color)" /> Patient File: {selectedPatientFile.fullName}
                </h3>
                <button
                  onClick={() => { setShowPatientFileModal(false); setSelectedPatientFile(null); }}
                  style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                ><X size={20} /></button>
              </div>

              {!matchBranch(selectedPatientFile) ? (
                <div style={{
                  padding: '50px 20px',
                  textAlign: 'center',
                  background: 'rgba(239, 68, 68, 0.05)',
                  border: '1px dashed rgba(239, 68, 68, 0.3)',
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '16px',
                  margin: '20px 0'
                }}>
                  <Lock size={48} color="#ef4444" />
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '700', color: '#ef4444' }}>Access Denied</h4>
                    <p style={{ margin: '8px 0 0 0', fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: '1.6', maxWidth: '500px' }}>
                      This patient belongs to another branch. You only have permission to view patient files and clinical details for patients registered in your assigned branch (<strong>{userData.branchName || userData.branchId}</strong>).
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Two Column Grid for Info & Prescription */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>

                    {/* Left Column: Details & Subject & Status */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                        <h4 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: 600, color: 'var(--primary-color)' }}>Clinical Queue Info</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 16px', fontSize: '13px' }}>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>Reg ID: </span>
                            <strong style={{ color: 'var(--text-main)' }}>{selectedPatientFile.registrationId || 'N/A'}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>Phone: </span>
                            <strong style={{ color: 'var(--text-main)' }}>{selectedPatientFile.phone || 'N/A'}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>Assigned Doctor: </span>
                            <strong style={{ color: 'var(--text-main)' }}>{selectedPatientFile.doctor || 'Unassigned'}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>Branch: </span>
                            <strong style={{ color: 'var(--text-main)' }}>{selectedPatientFile.branchName || selectedPatientFile.raw?.branchName || 'N/A'}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>Date & Slot: </span>
                            <strong style={{ color: 'var(--text-main)' }}>{selectedPatientFile.date} - {selectedPatientFile.timeSlot}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>Consultation: </span>
                            <strong style={{ color: 'var(--text-main)' }}>{selectedPatientFile.raw?.modeOfConsultation || 'In-Clinic'}</strong>
                          </div>
                        </div>

                        {/* Status Management */}
                        <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                          <div>
                            <span style={{ color: 'var(--text-muted)', fontSize: '13px', marginRight: '6px' }}>Status: </span>
                            <span className="badge" style={{
                              background: (selectedPatientFile.status || 'waiting') === 'booked' ? 'rgba(37, 142, 200, 0.15)' :
                                (selectedPatientFile.status || 'waiting') === 'waiting' ? 'rgba(168, 206, 58, 0.15)' :
                                  (selectedPatientFile.status || 'waiting') === 'in-consultation' ? 'rgba(245, 158, 11, 0.15)' :
                                    'rgba(16, 185, 129, 0.15)',
                              color: (selectedPatientFile.status || 'waiting') === 'booked' ? 'var(--primary-color)' :
                                (selectedPatientFile.status || 'waiting') === 'waiting' ? '#8fb82e' :
                                  (selectedPatientFile.status || 'waiting') === 'in-consultation' ? '#d97706' :
                                    '#10b981',
                              border: (selectedPatientFile.status || 'waiting') === 'booked' ? '1px solid rgba(37, 142, 200, 0.3)' :
                                (selectedPatientFile.status || 'waiting') === 'waiting' ? '1px solid rgba(168, 206, 58, 0.3)' :
                                  (selectedPatientFile.status || 'waiting') === 'in-consultation' ? '1px solid rgba(245, 158, 11, 0.3)' :
                                    '1px solid rgba(16, 185, 129, 0.3)',
                              padding: '4px 10px',
                              borderRadius: '12px',
                              fontSize: '11px',
                              fontWeight: '700'
                            }}>
                              {(selectedPatientFile.status || 'waiting').toUpperCase() === 'IN-CONSULTATION' ? 'CONSULTING' : (selectedPatientFile.status || 'waiting').toUpperCase()}
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: '8px' }}>
                            {((selectedPatientFile.status || 'waiting') === 'waiting' || (selectedPatientFile.status || 'waiting') === 'pending' || (selectedPatientFile.status || 'waiting') === 'booked') && (
                              <button
                                onClick={() => handleUpdateStatus('in-consultation')}
                                className="btn-primary"
                                style={{ padding: '6px 12px', fontSize: '11px', borderRadius: '6px' }}
                                disabled={updatingFile}
                              >
                                Start Consultation
                              </button>
                            )}
                            {(selectedPatientFile.status || 'waiting') === 'in-consultation' && (
                              <button
                                onClick={() => handleUpdateStatus('completed')}
                                className="btn-secondary"
                                style={{ padding: '6px 12px', fontSize: '11px', borderRadius: '6px', background: 'var(--primary-color)', color: '#fff', border: 'none' }}
                                disabled={updatingFile}
                              >
                                Complete Appointment
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Consultation Subject Complaints */}
                      <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                        <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', fontWeight: 600, color: 'var(--primary-color)' }}>Consultation Subject / Main Symptoms</h4>
                        <div style={{ display: 'flex', gap: '10px' }}>
                          <input
                            type="text"
                            className="glass-input"
                            style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
                            placeholder="e.g. Acute Migraine / Skin Allergy"
                            value={editedComplaint}
                            onChange={(e) => setEditedComplaint(e.target.value)}
                          />
                          <button
                            onClick={handleUpdateComplaint}
                            className="btn-secondary"
                            style={{ padding: '8px 14px', fontSize: '12px', borderRadius: '8px', fontWeight: '600' }}
                            disabled={updatingFile}
                          >
                            Update
                          </button>
                        </div>
                      </div>

                      {/* Current Doctor's Notes & Medicines */}
                      <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                        <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', fontWeight: 600, color: 'var(--primary-color)' }}>Doctor's Prescription & Notes</h4>

                        {((selectedPatientFile.diagnosisNotes || selectedPatientFile.raw?.diagnosisNotes) || ((selectedPatientFile.medicines && selectedPatientFile.medicines.length > 0) || (selectedPatientFile.raw?.medicines && selectedPatientFile.raw.medicines.length > 0))) ? (
                          <>
                            {(selectedPatientFile.diagnosisNotes || selectedPatientFile.raw?.diagnosisNotes) && (
                              <div style={{ marginBottom: '12px', fontStyle: 'italic', background: 'rgba(0,0,0,0.08)', padding: '10px', borderRadius: '6px' }}>
                                <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Diagnosis Notes: </span>
                                <span style={{ color: 'var(--text-main)', fontSize: '13px' }}>{selectedPatientFile.diagnosisNotes || selectedPatientFile.raw?.diagnosisNotes}</span>
                              </div>
                            )}
                            {((selectedPatientFile.medicines && selectedPatientFile.medicines.length > 0) || (selectedPatientFile.raw?.medicines && selectedPatientFile.raw.medicines.length > 0)) && (
                              <div style={{ background: 'rgba(37, 142, 200, 0.04)', padding: '12px', borderRadius: '6px', border: '1px solid rgba(37, 142, 200, 0.1)' }}>
                                <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--secondary-color)', marginBottom: '8px' }}>Medicines Prescribed:</div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                  {(selectedPatientFile.medicines || selectedPatientFile.raw?.medicines || []).map((med, mIdx) => (
                                    <div key={mIdx} style={{ fontSize: '12px', color: 'var(--text-main)', display: 'flex', justifyContent: 'space-between' }}>
                                      <span>• <strong>{med.name}</strong> <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>({med.type || 'N/A'})</span></span>
                                      <span>{med.timing || med.dosage} | {med.days} days</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <div style={{ textAlign: 'center', padding: '12px', color: 'var(--text-muted)', fontSize: '13px', fontStyle: 'italic' }}>
                            The doctor has not provided any digital notes or medicines for this consultation yet.
                          </div>
                        )}
                      </div>

                    </div>
                    {/* Right Column: Physical Prescription */}
                    <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--primary-color)' }}>Physical Prescription</h4>
                        {!(selectedPatientFile.status === 'done' || selectedPatientFile.paymentStatus === 'paid') && (
                          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '11px', fontWeight: '600', color: '#fff', background: 'var(--primary-color)', padding: '6px 12px', borderRadius: '6px' }}>
                            <Upload size={14} /> Upload
                            <input type="file" accept="image/*,.pdf" style={{ display: 'none' }} onChange={(e) => {
                              const file = e.target.files[0];
                              if (file) handleUploadPrescription(file);
                            }} />
                          </label>
                        )}
                      </div>

                      {updatingFile && (
                        <div style={{ fontSize: '12px', color: 'var(--primary-color)', textAlign: 'center', fontWeight: '600' }}>
                          Processing upload... Please wait.
                        </div>
                      )}

                      {/* Image Gallery */}
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))',
                        gap: '10px',
                        maxHeight: '180px',
                        overflowY: 'auto',
                        padding: '4px'
                      }}>
                        {(() => {
                          const urls = selectedPatientFile.raw?.prescriptionUrls || (selectedPatientFile.raw?.prescriptionUrl ? [selectedPatientFile.raw.prescriptionUrl] : []);
                          if (urls.length === 0) {
                            return (
                              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '30px 10px', color: 'var(--text-muted)', fontSize: '12px', border: '1px dashed var(--border-color)', borderRadius: '8px' }}>
                                No physical prescription photos uploaded.
                              </div>
                            );
                          }
                          return urls.map((url, index) => (
                            <div key={index} style={{ position: 'relative', width: '90px', height: '90px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                              <img
                                src={url}
                                alt={`Prescription ${index + 1}`}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
                                onClick={() => {
                                  setLightboxImages(urls);
                                  setLightboxIndex(index);
                                }}
                              />
                              {!(selectedPatientFile.status === 'completed' || selectedPatientFile.status === 'done') && (
                                <button
                                  onClick={() => handleRemovePrescription(index)}
                                  style={{
                                    position: 'absolute',
                                    top: '4px',
                                    right: '4px',
                                    background: 'rgba(239, 68, 68, 0.85)',
                                    border: 'none',
                                    borderRadius: '50%',
                                    width: '20px',
                                    height: '20px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#fff',
                                    cursor: 'pointer',
                                    padding: 0
                                  }}
                                >
                                  <X size={12} />
                                </button>
                              )}
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Section: Medical History */}
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <h4 style={{ margin: '0 0 14px 0', fontSize: '0.95rem', fontWeight: 600, color: 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Clock size={16} /> Medical History / Past Visits
                    </h4>

                    {loadingHistory ? (
                      <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '13px' }}>
                        Loading historical visits...
                      </div>
                    ) : patientFileHistory.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)', fontSize: '13px', background: 'rgba(0,0,0,0.05)', borderRadius: '8px' }}>
                        No previous completed visits recorded for this patient.
                      </div>
                    ) : (
                      <div style={{ maxHeight: '220px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', paddingRight: '6px' }}>
                        {patientFileHistory.map((visit, index) => {
                          const visitDate = visit.completedAt?.toDate ? visit.completedAt.toDate() : (visit.completedAt ? new Date(visit.completedAt) : (visit.updatedAt?.toDate ? visit.updatedAt.toDate() : new Date()));
                          const formattedDate = visitDate.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });

                          return (
                            <div key={visit.id} style={{ padding: '14px', borderRadius: '8px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', fontSize: '13px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                                <span style={{ fontWeight: '700', color: 'var(--text-main)' }}>{formattedDate} - {visit.timeSlot || visit.appointmentTime || 'N/A'}</span>
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '4px' }}>
                                  Dr. {visit.doctor || visit.doctorName || 'General Doctor'} ({visit.branchName || 'Main Branch'})
                                </span>
                              </div>

                              {visit.subject || visit.complaint ? (
                                <div style={{ marginBottom: '6px' }}>
                                  <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>Subject: </span>
                                  <span style={{ color: 'var(--text-main)' }}>{visit.subject || visit.complaint}</span>
                                </div>
                              ) : null}

                              {visit.diagnosisNotes && (
                                <div style={{ marginBottom: '6px', fontStyle: 'italic', background: 'rgba(0,0,0,0.08)', padding: '8px', borderRadius: '6px' }}>
                                  <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>Diagnosis Notes: </span>
                                  <span style={{ color: 'var(--text-main)', fontSize: '12px' }}>{visit.diagnosisNotes}</span>
                                </div>
                              )}

                              {visit.medicines && visit.medicines.length > 0 && (
                                <div style={{ background: 'rgba(37, 142, 200, 0.04)', padding: '10px', borderRadius: '6px', border: '1px solid rgba(37, 142, 200, 0.1)' }}>
                                  <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--secondary-color)', marginBottom: '4px' }}>Medicines Prescribed:</div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                    {visit.medicines.map((med, mIdx) => (
                                      <div key={mIdx} style={{ fontSize: '11px', color: 'var(--text-main)' }}>
                                        • <strong>{med.name}</strong> ({med.timing || med.dosage || 'N/A'})
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px', gap: '12px' }}>
                {(selectedPatientFile.status === 'completed' && selectedPatientFile.paymentStatus !== 'paid') && (
                  <button
                    onClick={() => {
                      setShowPatientFileModal(false);
                      setSelectedBill({ ...selectedPatientFile, source: 'patients' });
                      setShowPayModal(true);
                    }}
                    className="btn-primary"
                    style={{ padding: '8px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}
                  >
                    <Coins size={16} /> Collect Payment
                  </button>
                )}
                <button
                  onClick={() => { setShowPatientFileModal(false); setSelectedPatientFile(null); }}
                  className="btn-secondary"
                  style={{ padding: '8px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: '600' }}
                >
                  Close
                </button>
              </div>

            </div>
          </div>
        )}
        {/* Reschedule Modal */}
        {showRescheduleModal && rescheduleItem && (
          <div className="modal-backdrop" style={{
            display: 'flex',
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            zIndex: 1000,
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px'
          }}>
            <div className="glass-panel fade-in" style={{ width: '100%', maxWidth: '450px', padding: '30px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Calendar size={20} color="var(--primary-color)" /> Reschedule Appointment
                </h3>
                <button onClick={() => { setShowRescheduleModal(false); setRescheduleItem(null); }} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={20} /></button>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', border: '1px solid var(--border-color)', fontSize: '13px' }}>
                <div style={{ color: 'var(--text-muted)' }}>Patient Name</div>
                <div style={{ fontSize: '15px', fontWeight: 'bold', marginTop: '2px', color: 'var(--text-main)' }}>{rescheduleItem.fullName}</div>
              </div>

              <form onSubmit={handleRescheduleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Select Doctor</label>
                  <select
                    className="glass-input"
                    required
                    value={rescheduleDoctor}
                    onChange={(e) => {
                      const docName = e.target.value;
                      const docObj = doctors.find(d => d.name === docName);
                      const branches = (docObj && docObj.timings) ? docObj.timings.map(t => t.branch) : getDoctorBranches(docName);
                      const userBranch = branches.find(b => {
                        if (!userData?.branchId) return false;
                        const normB = normalizeBranch(b);
                        const normUserId = normalizeBranch(userData.branchId);
                        const normUserName = normalizeBranch(userData.branchName);
                        return normB === normUserId || normB === normUserName;
                      }) || branches[0] || '';

                      setRescheduleDoctor(docName);
                      setRescheduleBranch(userBranch);
                      setRescheduleTime(''); // Reset slot
                    }}
                  >
                    <option value="">-- Choose Doctor --</option>
                    {doctors
                      .filter(d => {
                        if (!userData?.branchId) return true;
                        const doctorBranches = d.timings ? d.timings.map(t => t.branch) : getDoctorBranches(d.name);
                        const normUserId = normalizeBranch(userData.branchId);
                        const normUserName = normalizeBranch(userData.branchName);
                        return doctorBranches.some(b => {
                          const normB = normalizeBranch(b);
                          return normB === normUserId || normB === normUserName;
                        });
                      })
                      .map(d => (
                        <option key={d.id} value={d.name}>{d.name} ({d.specialty || 'Physician'})</option>
                      ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Select Branch</label>
                  <select
                    className="glass-input"
                    required
                    value={rescheduleBranch}
                    disabled={!rescheduleDoctor || !!userData?.branchId}
                    onChange={(e) => {
                      setRescheduleBranch(e.target.value);
                      setRescheduleTime('');
                    }}
                  >
                    {!rescheduleDoctor ? (
                      <option value="">-- Select Doctor First --</option>
                    ) : (
                      (() => {
                        const docObj = doctors.find(d => d.name === rescheduleDoctor);
                        const branches = (docObj && docObj.timings) ? docObj.timings.map(t => t.branch) : getDoctorBranches(rescheduleDoctor);
                        return branches
                          .filter(b => {
                            if (!userData?.branchId) return true;
                            const normB = normalizeBranch(b);
                            const normUserId = normalizeBranch(userData.branchId);
                            const normUserName = normalizeBranch(userData.branchName);
                            return normB === normUserId || normB === normUserName;
                          })
                          .map(b => (
                            <option key={b} value={b}>{b}</option>
                          ));
                      })()
                    )}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Appointment Date</label>
                  <input
                    type="date"
                    className="glass-input"
                    required
                    value={rescheduleDate}
                    onChange={(e) => {
                      setRescheduleDate(e.target.value);
                      setRescheduleTime('');
                    }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Available Slots / Time</label>
                  <select
                    className="glass-input"
                    required
                    value={rescheduleTime}
                    disabled={!rescheduleDoctor || !rescheduleBranch || !rescheduleDate}
                    onChange={(e) => setRescheduleTime(e.target.value)}
                  >
                    <option value="">-- Select Time Slot --</option>
                    {(() => {
                      const doctorObj = doctors.find(d => d.name === rescheduleDoctor);
                      const slots = generateSlotsForSelected(rescheduleDoctor, doctorObj, rescheduleBranch, rescheduleDate);
                      const displaySlots = [...slots];
                      if (rescheduleTime && !displaySlots.includes(rescheduleTime)) {
                        displaySlots.unshift(rescheduleTime);
                      }
                      return displaySlots.map(slot => (
                        <option key={slot} value={slot}>{slot}</option>
                      ));
                    })()}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => { setShowRescheduleModal(false); setRescheduleItem(null); }}
                    className="btn-secondary"
                    style={{ flex: 1, padding: '10px 0', fontSize: '13px' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={rescheduling}
                    style={{ flex: 1.5, padding: '10px 0', fontSize: '13px' }}
                  >
                    {rescheduling ? 'Rescheduling...' : 'Confirm Reschedule'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Prescription Lightbox Modal */}
        {lightboxIndex >= 0 && lightboxImages.length > 0 && (
          <div className="modal-backdrop" style={{
            display: 'flex',
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            zIndex: 2000,
            justifyContent: 'center',
            alignItems: 'center',
            userSelect: 'none'
          }}>
            {/* Close Button */}
            <button
              onClick={() => setLightboxIndex(-1)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                background: 'rgba(255,255,255,0.1)',
                border: 'none',
                color: '#fff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                width: '40px',
                height: '40px',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
            >
              <X size={24} />
            </button>

            {/* Left Button */}
            {lightboxImages.length > 1 && (
              <button
                onClick={() => setLightboxIndex((prev) => (prev - 1 + lightboxImages.length) % lightboxImages.length)}
                style={{
                  position: 'absolute',
                  left: '30px',
                  background: 'rgba(255,255,255,0.1)',
                  border: 'none',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  width: '50px',
                  height: '50px',
                  transition: 'all 0.2s ease',
                  fontSize: '24px',
                  lineHeight: '46px',
                  textAlign: 'center'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
              >
                ‹
              </button>
            )}

            {/* Main Image Container */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              maxWidth: '85vw',
              maxHeight: '80vh',
              gap: '16px'
            }}>
              <img
                src={lightboxImages[lightboxIndex]}
                alt={`Prescription Page ${lightboxIndex + 1}`}
                style={{
                  maxWidth: '100%',
                  maxHeight: '75vh',
                  objectFit: 'contain',
                  borderRadius: '12px',
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                }}
              />
              <div style={{
                color: '#fff',
                fontSize: '14px',
                fontWeight: '600',
                background: 'rgba(0,0,0,0.4)',
                padding: '6px 16px',
                borderRadius: '20px'
              }}>
                Image {lightboxIndex + 1} of {lightboxImages.length}
              </div>
            </div>

            {/* Right Button */}
            {lightboxImages.length > 1 && (
              <button
                onClick={() => setLightboxIndex((prev) => (prev + 1) % lightboxImages.length)}
                style={{
                  position: 'absolute',
                  right: '30px',
                  background: 'rgba(255,255,255,0.1)',
                  border: 'none',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  width: '50px',
                  height: '50px',
                  transition: 'all 0.2s ease',
                  fontSize: '24px',
                  lineHeight: '46px',
                  textAlign: 'center'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
              >
                ›
              </button>
            )}
          </div>
        )}
      </main>

      {/* SUCCESS CONFIRMATION MODAL */}
      {showBookingSuccess && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div className="fade-in" style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '32px', width: '90%', maxWidth: '400px', textAlign: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ width: '64px', height: '64px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <CheckCircle2 size={32} />
            </div>
            <h2 style={{ margin: '0 0 10px 0', color: '#0f172a', fontSize: '1.5rem', fontWeight: 'bold' }}>Booking Confirmed!</h2>
            <p style={{ color: '#64748b', fontSize: '0.95rem', marginBottom: '24px', lineHeight: '1.5' }}>
              <strong>{bookedPatientInfo?.name}</strong> has been successfully registered and added to <strong>{bookedPatientInfo?.doctor}</strong>'s waiting queue at {bookedPatientInfo?.branch}.
            </p>
            <button
              onClick={() => {
                setShowBookingSuccess(false);
                setActiveTab('dashboard'); // Redirect to dashboard
              }}
              style={{ backgroundColor: 'var(--primary-color)', color: '#fff', border: 'none', padding: '12px 24px', borderRadius: '8px', fontSize: '1rem', fontWeight: '600', cursor: 'pointer', width: '100%', transition: 'background-color 0.2s' }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#0284c7'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--primary-color)'}
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReceptionDashboard;
