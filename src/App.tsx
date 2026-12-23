/// <reference types="vite/client" />
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import { 
  ShoppingCart, 
  Search, 
  Package, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  Plus, 
  Trash2, 
  X,
  CreditCard,
  User,
  ArrowRight,
  ArrowLeft,
  Banknote,
  DollarSign,
  Ticket,
  Printer,
  Save,
  FileText,
  Users,
  Settings,
  Calculator,
  Tag,
  Barcode,
  ClipboardList,
  LayoutDashboard,
  Calendar,
  ChevronDown,
  Pencil,
  LayoutGrid,
  Zap,
  BarChart3,
  Star,
  FileUp,
  Check,
  ChevronUp,
  FilePlus,
  Eye,
  Camera,
  Image as ImageIcon,
  Upload,
  Edit2,
  ArrowDownCircle,
  ArrowUpCircle,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Clock,
  Download,
  ArrowRightLeft,
  History,
  MessageCircle,
  Menu,
  Info,
  Bell,
  Archive,
  Scale,
  Monitor,
  Lock,
  Unlock,
  Key,
  Shield,
  UserCheck,
  UserX,
  LogOut,
  Cloud,
  CloudOff,
  RefreshCw,
  Mail,
  Ban,
  RotateCcw,
  Hash,
  Type,
  Bold,
  Phone,
  MapPin,
  Briefcase,
  Globe,
  Languages,
  Laptop,
  HardDrive,
  Copy,
  Folder,
  FolderOpen,
  Layers,
  CheckSquare,
  Square
} from 'lucide-react';
import { Language, LANGUAGES, getTranslation } from './i18n';

const AVAILABLE_FONTS = [
  { name: 'Standard (Sans)', value: '"Inter", sans-serif' },
  { name: 'Modern (Grotesk)', value: '"Space Grotesk", sans-serif' },
  { name: 'Classic (Serif)', value: '"Playfair Display", serif' },
  { name: 'Technical (Mono)', value: '"JetBrains Mono", monospace' },
  { name: 'Elegant (Outfit)', value: '"Outfit", sans-serif' },
  { name: 'Impact (Anton)', value: '"Anton", sans-serif' },
  { name: 'Handwritten (Satisfy)', value: '"Satisfy", cursive' }
];
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  onAuthStateChanged, 
  User as FirebaseUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  deleteDoc,
  onSnapshot, 
  query, 
  where,
  updateDoc,
  Timestamp,
  serverTimestamp,
  writeBatch,
  getDocFromServer
} from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';

import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);
const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Types
interface FirestoreErrorInfo {
  error: string;
  operationType: 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';
  path: string | null;
  authInfo: {
    userId: string;
    email: string;
    emailVerified: boolean;
    isAnonymous: boolean;
    providerInfo: { providerId: string; displayName: string; email: string; }[];
  }
}

// Error handling logic
function handleFirestoreError(error: any, operationType: FirestoreErrorInfo['operationType'], path: string | null = null): void {
  const authInfo = auth.currentUser ? {
    userId: auth.currentUser.uid,
    email: auth.currentUser.email || '',
    emailVerified: auth.currentUser.emailVerified,
    isAnonymous: auth.currentUser.isAnonymous,
    providerInfo: auth.currentUser.providerData.map(p => ({
      providerId: p.providerId,
      displayName: p.displayName || '',
      email: p.email || '',
    }))
  } : {
    userId: 'unauthenticated',
    email: '',
    emailVerified: false,
    isAnonymous: true,
    providerInfo: []
  };

  const errorInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo
  };
  console.error("Firestore Error Gracefully Handled:", errorInfo);
}

// Global test function
async function testConnection() {
  console.log("Iniciando prueba de conexión con Firebase...");
  try {
    await getDocFromServer(doc(db, '_connection_test_', 'ping'));
    console.log("Conexión con Firebase establecida correctamente.");
  } catch (error: any) {
    if (error.code !== 'permission-denied') {
      console.error("Error de conexión Firebase:", error.message);
    }
  }
}

// Mock Data (Empty by default as requested)
const PRODUCTS: any[] = [];

const normalizeProductRecord = (p: any, fallbackIdx = 0): any => {
  if (!p || typeof p !== 'object') return null;
  const rawId = p.id !== undefined && p.id !== null && String(p.id).trim() !== '' ? p.id : (p.barcode || `prod_${Date.now()}_${fallbackIdx}`);
  const nameVal = (p.name || p.description || 'Producto').toString().trim();
  const descVal = (p.description || p.name || nameVal).toString().trim();
  const barcodeVal = (p.barcode !== undefined && p.barcode !== null ? String(p.barcode) : '').trim();
  const sellPriceVal = Number.isFinite(Number(p.sellPrice ?? p.price)) ? Math.max(0, Number(p.sellPrice ?? p.price)) : 0;
  const costPriceVal = Number.isFinite(Number(p.costPrice)) ? Math.max(0, Number(p.costPrice)) : 0;
  const wholesalePriceVal = Number.isFinite(Number(p.wholesalePrice)) ? Math.max(0, Number(p.wholesalePrice)) : sellPriceVal;
  const stockVal = Number.isFinite(Number(p.stock ?? p.currentStock)) ? Number(p.stock ?? p.currentStock) : 0;
  const minStockVal = Number.isFinite(Number(p.minStock)) ? Number(p.minStock) : 0;
  const deptVal = (p.department || p.category || 'Sin Departamento').toString().trim() || 'Sin Departamento';

  return {
    ...p,
    id: rawId,
    barcode: barcodeVal,
    name: nameVal,
    description: descVal,
    sellPrice: sellPriceVal,
    price: sellPriceVal,
    costPrice: costPriceVal,
    wholesalePrice: wholesalePriceVal,
    stock: stockVal,
    currentStock: stockVal,
    minStock: minStockVal,
    department: deptVal,
    category: deptVal,
    useInventory: p.useInventory !== undefined ? Boolean(p.useInventory) : true,
    sellType: p.sellType || 'unit'
  };
};

const pickBetterProductRecord = (existing: any, incoming: any): any => {
  const mergedImage = incoming.image || existing.image || null;
  const existingScore = (existing.image ? 2 : 0) + (Number(existing.stock || 0) > 0 ? 1 : 0);
  const incomingScore = (incoming.image ? 2 : 0) + (Number(incoming.stock || 0) > 0 ? 1 : 0);
  const winner = incomingScore >= existingScore ? incoming : existing;
  return {
    ...winner,
    image: mergedImage
  };
};

const deduplicateProducts = (list: any[]): any[] => {
  if (!Array.isArray(list)) return [];
  const byId = new Map<string, any>();
  const byCloneSignature = new Map<string, string>();

  list.forEach((raw, idx) => {
    const normalized = normalizeProductRecord(raw, idx);
    if (!normalized) return;

    const idKey = String(normalized.id);
    if (byId.has(idKey)) {
      byId.set(idKey, pickBetterProductRecord(byId.get(idKey), normalized));
      return;
    }

    const bc = (normalized.barcode || '').trim().toLowerCase();
    const nm = (normalized.name || '').trim().toLowerCase();
    if (bc && nm) {
      const sig = `${bc}||${nm}`;
      const existingId = byCloneSignature.get(sig);
      if (existingId && byId.has(existingId)) {
        byId.set(existingId, pickBetterProductRecord(byId.get(existingId), { ...normalized, id: byId.get(existingId).id }));
        return;
      }
      byCloneSignature.set(sig, idKey);
    }

    byId.set(idKey, normalized);
  });

  return Array.from(byId.values());
};

const generateUniqueProductId = (existing: any[]): number => {
  const usedIds = new Set(existing.map(p => String(p.id)));
  let candidate = Date.now() * 1000 + Math.floor(Math.random() * 1000);
  while (usedIds.has(String(candidate))) {
    candidate += 1;
  }
  return candidate;
};

const buildFirestoreProductPayload = (p: any) => {
  const normalized = normalizeProductRecord(p);
  const safeName = (normalized.name || 'Producto').slice(0, 200);
  const safeDesc = (normalized.description || safeName).slice(0, 500);
  return {
    ...normalized,
    name: safeName,
    description: safeDesc,
    sellPrice: Math.max(0, Number(normalized.sellPrice ?? normalized.price ?? 0) || 0),
    price: Math.max(0, Number(normalized.price ?? normalized.sellPrice ?? 0) || 0)
  };
};

const saveProductsOverflowDB = (json: string): Promise<void> => {
  return new Promise((resolve) => {
    try {
      if (typeof window === 'undefined' || !window.indexedDB) return resolve();
      const req = window.indexedDB.open('yg_pos_storage', 1);
      req.onupgradeneeded = () => {
        const dbInst = req.result;
        if (!dbInst.objectStoreNames.contains('kv')) {
          dbInst.createObjectStore('kv');
        }
      };
      req.onsuccess = () => {
        try {
          const tx = req.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(json, 'yg_products');
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      };
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
};

const loadProductsOverflowDB = (): Promise<any[] | null> => {
  return new Promise((resolve) => {
    try {
      if (typeof window === 'undefined' || !window.indexedDB) return resolve(null);
      const req = window.indexedDB.open('yg_pos_storage', 1);
      req.onupgradeneeded = () => {
        const dbInst = req.result;
        if (!dbInst.objectStoreNames.contains('kv')) {
          dbInst.createObjectStore('kv');
        }
      };
      req.onsuccess = () => {
        try {
          const tx = req.result.transaction('kv', 'readonly');
          const getReq = tx.objectStore('kv').get('yg_products');
          getReq.onsuccess = () => {
            try {
              const raw = getReq.result;
              if (typeof raw === 'string') {
                const parsed = JSON.parse(raw);
                resolve(Array.isArray(parsed) ? deduplicateProducts(parsed) : null);
              } else {
                resolve(null);
              }
            } catch {
              resolve(null);
            }
          };
          getReq.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
};

interface CartItem {
  id: number | string;
  name: string;
  price: number;
  costPrice: number;
  quantity: number;
  cartItemId?: string;
  isPromo?: boolean;
  promoId?: number;
  promoProducts?: Array<{ id: number | string; name: string; quantity: number }>;
}

interface Product {
  id: number | string;
  name: string;
  price: number;
  costPrice: number;
  category: string;
  stock: number;
  minStock: number;
  barcode: string;
  image: string | null;
  department: string;
  useInventory: boolean;
}

interface Sale {
  id: number;
  items: any[];
  subtotal: number;
  discount: number;
  itbis: number;
  taxName?: string;
  taxRate?: number;
  tipAmount: number;
  total: number;
  date: string;
  paymentMethod: string;
  cashier: string;
  customerId: number | null;
  usdInfo: {
    rate: number;
    received: number;
    changeDop: number;
  };
  status: 'completada' | 'cancelada' | 'devuelta';
  employeeName?: string; // Added for service assignment
}

interface Promotion {
  id: number;
  title: string;
  description: string;
  image: string | null;
  startDate: string;
  endDate: string;
  active: boolean;
  price?: number;
  costPrice?: number;
  productIds?: Array<number | string>;
}

interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string;
  rnc?: string;
  address: string;
  points: number;
  balance: number;
  discountPercentage?: number;
  createdAt: string;
}

interface FinancingPayment {
  id: number;
  amount: number;
  date: string;
  note: string;
  method?: string;
}

interface Financing {
  id: number;
  customerId: number;
  customerName: string;
  totalAmount: number;
  remainingAmount: number;
  downPayment: number;
  installmentsCount: number;
  installmentsFrequency: 'semanal' | 'quincenal' | 'mensual';
  startDate: string;
  status: 'activo' | 'completado' | 'atrasado';
  payments: FinancingPayment[];
  items: CartItem[];
}

interface ClientFinancingFolder {
  folderKey: string;
  customerId: number | string | null;
  customerName: string;
  customer?: Customer;
  financings: Financing[];
  pendingFinancings: Financing[];
  totalFinanced: number;
  totalRemaining: number;
  totalPaid: number;
  activeCount: number;
  overdueCount: number;
  completedCount: number;
  folderStatus: 'atrasado' | 'activo' | 'completado';
  lastActivityDate: string;
}

interface FinancingReceiptContractItem {
  financingId: number | string;
  amountApplied: number;
  previousRemaining: number;
  newRemaining: number;
  statusAfter: 'activo' | 'completado' | 'atrasado';
}

interface FinancingReceiptData {
  receiptId: string;
  date: string;
  customerId: number | string | null;
  customerName: string;
  customerPhone: string;
  customerRnc?: string;
  cashier: string;
  paymentMethod: string;
  note: string;
  isFullPayoff: boolean;
  isGrouped: boolean;
  amountPaid: number;
  previousSelectedDebt: number;
  remainingSelectedDebt: number;
  totalClientRemainingAfter: number;
  contracts: FinancingReceiptContractItem[];
}

interface CashOut {
  id: number;
  amount: number;
  description: string;
  category: string;
  date: string;
  cashier: string;
}

interface UserPermissions {
  canManageProducts: boolean;
  canManageInventory: boolean;
  canManageCustomers: boolean;
  canViewSales: boolean;
  canDeleteSales: boolean;
  canViewFinances: boolean;
  canPerformCorte: boolean;
  canManageSettings: boolean;
  canManageUsers: boolean;
  canManageSalidas: boolean;
  canEditPrices: boolean;
}

interface OpenAccount {
  id: number;
  name: string;
  items: CartItem[];
  total: number;
  createdAt: string;
  customerId?: number | null;
  turnNumber?: number; // Added for Turnos
  employeeName?: string; // Added for turn assignment
}

interface Quotation {
  id: number;
  items: CartItem[];
  subtotal: number;
  discount: number;
  itbis: number;
  taxName?: string;
  taxRate?: number;
  total: number;
  createdAt: string;
  validUntil: string;
  customerId: number | null;
  customerName: string;
  notes?: string;
  status: 'pendiente' | 'aceptada' | 'vencida';
}

interface AppUser {
  id: number;
  name: string;
  username: string;
  pin: string;
  role: 'admin' | 'cajero';
  permissions: UserPermissions;
  active: boolean;
}

interface Employee {
  id: number;
  name: string;
  phone: string;
  address: string;
  photo: string | null;
  area: string;
  active: boolean;
}

interface ClosedShift {
  id: number;
  startTime: string;
  endTime: string;
  dateStr: string;
  cashier: string;
  initialCash: number;
  cashSales: number;
  cardSales: number;
  transferSales: number;
  dolaresSales: number;
  expenses: number;
  expectedCash: number;
  countedCash: number;
  grossSales: number;
  totalCost: number;
  netProfit: number;
  transactionsCount: number;
}

const CustomerSearchSelect = ({ 
  customers, 
  value, 
  onChange, 
  placeholder = "-- Seleccione Cliente --",
  colorScheme = "blue",
  allowClear = true,
  className = ""
}: { 
  customers: Customer[], 
  value: number | null, 
  onChange: (id: number | null) => void,
  placeholder?: string,
  colorScheme?: "blue" | "yellow" | "orange" | "red",
  allowClear?: boolean,
  className?: string
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  
  const filtered = customers.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) ||
    (c.rnc && c.rnc.includes(search))
  );

  const selected = customers.find(c => c.id === value);

  const schemes = {
    blue: {
      border: "border-blue-500",
      ring: "focus:ring-blue-100",
      text: "text-blue-700",
      bg: "bg-blue-50",
      hover: "hover:bg-blue-100",
      icon: "text-blue-400"
    },
    yellow: {
      border: "border-yellow-500",
      ring: "focus:ring-yellow-100",
      text: "text-yellow-700",
      bg: "bg-yellow-50",
      hover: "hover:bg-yellow-100",
      icon: "text-yellow-400"
    },
    orange: {
      border: "border-orange-400",
      ring: "focus:ring-orange-100",
      text: "text-orange-700",
      bg: "bg-orange-50",
      hover: "hover:bg-orange-100",
      icon: "text-orange-400"
    },
    red: {
      border: "border-red-500",
      ring: "focus:ring-red-100",
      text: "text-red-700",
      bg: "bg-red-50",
      hover: "hover:bg-red-100",
      icon: "text-red-400"
    }
  };

  const scheme = schemes[colorScheme];

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full bg-white border-2 ${scheme.border} rounded-xl p-3 text-left font-bold text-gray-700 outline-none focus:ring-4 ${scheme.ring} transition-all flex justify-between items-center shadow-sm`}
      >
        <span className={`${selected ? "text-gray-900" : "text-gray-400"} truncate`}>
          {selected ? selected.name : placeholder}
        </span>
        <ChevronDown size={18} className={`transition-transform flex-shrink-0 ml-2 ${isOpen ? 'rotate-180' : ''} ${scheme.icon}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-[150]" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-2xl border-2 border-gray-100 z-[160] overflow-hidden flex flex-col max-h-[350px]"
            >
              <div className="p-3 border-b-2 border-gray-50 bg-gray-50/30">
                <div className="relative" onClick={e => e.stopPropagation()}>
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    autoFocus
                    type="text"
                    placeholder="Buscar cliente..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-white border-2 border-gray-100 rounded-xl py-2 pl-9 pr-4 text-xs font-black uppercase tracking-tight text-gray-700 outline-none focus:border-blue-400 transition-all"
                  />
                </div>
              </div>

              <div className="overflow-y-auto custom-scrollbar">
                {allowClear && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange(null);
                      setIsOpen(false);
                      setSearch("");
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-50 transition-all flex items-center justify-between group"
                  >
                    <span className="text-gray-400 font-bold italic text-xs uppercase tracking-widest">-- Quitar Selección --</span>
                  </button>
                )}
                {filtered.map(c => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onChange(c.id);
                      setIsOpen(false);
                      setSearch("");
                    }}
                    className={`w-full text-left px-4 py-3 border-b border-gray-50 transition-all flex items-center justify-between group ${scheme.hover} ${value === c.id ? scheme.bg : ''}`}
                  >
                    <div className="min-w-0 pr-4 text-left">
                      <div className={`font-black uppercase tracking-tight truncate text-xs ${value === c.id ? scheme.text : 'text-gray-800'}`}>{c.name}</div>
                      <div className="flex gap-2 mt-0.5">
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">Tel: {c.phone}</span>
                        {c.rnc && <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">{c.rnc}</span>}
                      </div>
                    </div>
                    {value === c.id && <Check size={14} className={scheme.text} />}
                  </button>
                ))}
                {filtered.length === 0 && (
                  <div className="p-8 text-center text-gray-300">
                    <Search size={24} className="mx-auto mb-2 opacity-20" />
                    <p className="font-black uppercase text-[10px] tracking-widest">No hay resultados</p>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

const DEFAULT_ADMIN: AppUser = {
  id: 1,
  name: 'Administrador',
  username: 'admin',
  pin: '2626',
  role: 'admin',
  active: true,
  permissions: {
    canManageProducts: true,
    canManageInventory: true,
    canManageCustomers: true,
    canViewSales: true,
    canDeleteSales: true,
    canViewFinances: true,
    canPerformCorte: true,
    canManageSettings: true,
    canManageUsers: true,
    canManageSalidas: true,
    canEditPrices: true,
  }
};

export default function App() {
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [businessInfo, setBusinessInfo] = useState<any>(null);
  const [allBusinesses, setAllBusinesses] = useState<any[]>([]);
  const [showCloudModal, setShowCloudModal] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);

  const isSuperAdmin = useMemo(() => {
    return fbUser?.email === 'izar.salas262@gmail.com';
  }, [fbUser]);

  // Sync all businesses for SuperAdmin
  useEffect(() => {
    if (isSuperAdmin) {
      const unsub = onSnapshot(collection(db, 'businesses'), (snap) => {
        setAllBusinesses(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
      return () => unsub();
    } else {
      setAllBusinesses([]);
    }
  }, [isSuperAdmin]);

  // Auth Listener
  useEffect(() => {
    // Safety timeout to ensure isAuthLoading doesn't stay true forever
    const safetyTimer = setTimeout(() => {
      setIsAuthLoading(false);
    }, 5000);

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      setIsAuthLoading(false);
      clearTimeout(safetyTimer);
      if (user) {
        testConnection();
      } else {
        setBusinessInfo(null);
        // Revenir a datos locales
        try {
          const savedProducts = localStorage.getItem('yg_products');
          if (savedProducts) {
            const parsed = JSON.parse(savedProducts);
            setProductsList(Array.isArray(parsed) ? deduplicateProducts(parsed) : PRODUCTS);
          } else {
            loadProductsOverflowDB().then((overflow) => {
              if (overflow && overflow.length > 0) {
                setProductsList(overflow);
              } else {
                setProductsList(PRODUCTS);
              }
            });
          }
        } catch (e) {
          console.error("Error loading products from local storage", e);
          setProductsList(PRODUCTS);
        }
        
        try {
          const savedCustomers = localStorage.getItem('yg_customers');
          if (savedCustomers) {
            const parsed = JSON.parse(savedCustomers);
            setCustomersList(Array.isArray(parsed) ? parsed : []);
          } else {
            setCustomersList([]);
          }
        } catch (e) {
          console.error("Error loading customers from local storage", e);
          setCustomersList([]);
        }
        
        try {
          const savedUsers = localStorage.getItem('yg_users');
          if (savedUsers) {
            const parsed = JSON.parse(savedUsers);
            setUsersList(Array.isArray(parsed) ? parsed : [DEFAULT_ADMIN]);
          } else {
            setUsersList([DEFAULT_ADMIN]);
          }
        } catch (e) {
          console.error("Error loading users from local storage", e);
          setUsersList([DEFAULT_ADMIN]);
        }
        
        try {
          const savedSales = localStorage.getItem('yg_sales');
          if (savedSales) {
            const parsed = JSON.parse(savedSales);
            setSalesHistory(Array.isArray(parsed) ? parsed : []);
          } else {
            setSalesHistory([]);
          }
        } catch (e) {
          console.error("Error loading sales from local storage", e);
          setSalesHistory([]);
        }

        try {
          const savedFinancings = localStorage.getItem('yg_financings');
          if (savedFinancings) {
            const parsed = JSON.parse(savedFinancings);
            setFinancingsList(Array.isArray(parsed) ? parsed : []);
          } else {
            setFinancingsList([]);
          }
        } catch (e) {
          console.error("Error loading financings from local storage", e);
          setFinancingsList([]);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Is Subscription Expired?
  const isSubscriptionExpired = useMemo(() => {
    if (!fbUser || !businessInfo || isSuperAdmin) return false;
    if (businessInfo.status === 'expired') return true;
    if (!businessInfo.subscriptionEndDate) return false;
    const endDate = new Date(businessInfo.subscriptionEndDate);
    if (isNaN(endDate.getTime())) return false;
    return new Date() > endDate;
  }, [fbUser, businessInfo, isSuperAdmin]);

  const isTrialAccount = useMemo(() => {
    if (!fbUser || !businessInfo || isSuperAdmin) return false;
    return businessInfo.status === 'trial';
  }, [fbUser, businessInfo, isSuperAdmin]);

  // Cloud Sync Effect
  useEffect(() => {
    if (!fbUser) return;

    setIsSyncing(true);
    const busId = fbUser.uid;
    
    // Subscribe to Business Info
    const unsubBus = onSnapshot(doc(db, 'businesses', busId), (snap) => {
      if (snap.exists()) {
        setBusinessInfo(snap.data());
      } else {
        // Initial setup if business doesn't exist (7-day trial managed by server rules)
        const initialData = {
          ownerId: fbUser.uid,
          email: fbUser.email,
          name: ticketConfig.storeName,
          createdAt: new Date().toISOString(),
          subscriptionEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          status: 'trial'
        };
        setDoc(doc(db, 'businesses', busId), initialData);
        setBusinessInfo(initialData);
      }
    }, (err) => handleFirestoreError(err, 'get', `businesses/${busId}`));

    // Subscribe to collections
    const unsubProducts = onSnapshot(collection(db, `businesses/${busId}/products`), (snap) => {
      const data = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      if (data.length > 0) setProductsList(deduplicateProducts(data as any[]));
    }, (err) => handleFirestoreError(err, 'list', `businesses/${busId}/products`));

    const unsubSales = onSnapshot(collection(db, `businesses/${busId}/sales`), (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      if (data.length > 0) setSalesHistory(data as any);
    }, (err) => handleFirestoreError(err, 'list', `businesses/${busId}/sales`));

    const unsubCustomers = onSnapshot(collection(db, `businesses/${busId}/customers`), (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      if (data.length > 0) setCustomersList(data as any);
    }, (err) => handleFirestoreError(err, 'list', `businesses/${busId}/customers`));

    const unsubUsers = onSnapshot(collection(db, `businesses/${busId}/users`), (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      if (data.length > 0) {
        setUsersList(data as any);
      } else {
        // Si no hay usuarios en la nube, creamos el admin maestro
        const defaultAdmin = DEFAULT_ADMIN;
        setDoc(doc(db, `businesses/${busId}/users`, defaultAdmin.id.toString()), defaultAdmin);
        setUsersList([defaultAdmin]);
      }
    }, (err) => handleFirestoreError(err, 'list', `businesses/${busId}/users`));

    const unsubCashOuts = onSnapshot(collection(db, `businesses/${busId}/cashouts`), (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      if (data.length > 0) setCashOutsList(data as any);
    }, (err) => handleFirestoreError(err, 'list', `businesses/${busId}/cashouts`));

    const unsubFinancings = onSnapshot(collection(db, `businesses/${busId}/financings`), (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      if (data.length > 0) setFinancingsList(data as any);
    }, (err) => handleFirestoreError(err, 'list', `businesses/${busId}/financings`));

    setIsSyncing(false);

    return () => {
      unsubBus();
      unsubProducts();
      unsubSales();
      unsubCustomers();
      unsubUsers();
      unsubCashOuts();
      unsubFinancings();
    };
  }, [fbUser]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail || !authPassword) {
      showMessage('Por favor ingrese correo y contraseña', 'error');
      return;
    }
    
    setIsAuthLoading(true);
    
    try {
      console.log("Intentando login para:", authEmail);
      await signInWithEmailAndPassword(auth, authEmail, authPassword);
      console.log("Login exitoso en Firebase Auth");
      showMessage('Conexión establecida. Entrando...', 'success');
      
      // Limpiar password y cerrar formularios
      setAuthPassword('');
      setShowEmailForm(false);
      setShowCloudModal(false);
      
      // Intentar login inmediato con un admin o fallback
      const admin = usersList.find(u => u.role === 'admin' && u.active) || usersList[0] || DEFAULT_ADMIN;
      console.log("Seleccionando usuario inicial:", admin.name);
      setCurrentUser(admin);
      setShowLogin(false);
      
    } catch (error: any) {
      console.error("Error de autenticación completo:", error);
      
      if (error.code === 'auth/too-many-requests') {
        showMessage('DEMASIADOS INTENTOS: Espere unos minutos antes de volver a intentar.', 'error');
      } else if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        showMessage('CREDENCIALES INCORRECTAS: Verifique su correo y contraseña.', 'error');
      } else if (error.code === 'auth/user-not-found') {
        showMessage('USUARIO NO ENCONTRADO: El correo no está registrado en Firebase.', 'error');
      } else if (error.code === 'auth/invalid-email') {
        showMessage('CORREO INVÁLIDO: El formato del correo no es correcto.', 'error');
      } else if (error.code === 'auth/operation-not-allowed') {
        showMessage('ERROR DE FIREBASE: El proveedor de Correo/Contraseña no está habilitado en la consola de Firebase.', 'error');
      } else if (error.code === 'auth/network-request-failed') {
        showMessage('ERROR DE RED: No hay conexión con los servidores de Firebase.', 'error');
      } else {
        showMessage('ERROR: ' + (error.message || 'Ocurrió un problema al iniciar sesión'), 'error');
      }
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    if (isAuthLoading) return;
    setIsAuthLoading(true);
    setGoogleAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showMessage('Sesión iniciada con Google. Sincronizando...', 'success');
      setShowEmailForm(false);
      setShowCloudModal(false);

      const admin = usersList.find(u => u.role === 'admin' && u.active) || usersList[0] || DEFAULT_ADMIN;
      setCurrentUser(admin);
      setShowLogin(false);
    } catch (error: any) {
      let msg = '';
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        msg = 'Inicio de sesión con Google cancelado o cerrado antes de elegir correo.';
        showMessage(msg, 'info');
      } else if (error.code === 'auth/popup-blocked') {
        msg = 'El navegador bloqueó la ventana de Google. Permite ventanas emergentes e intenta de nuevo.';
        showMessage(msg, 'error');
      } else if (error.code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'este dominio';
        msg = `El dominio "${host}" no está autorizado en Firebase. Agrégalo en Firebase → Authentication → Settings → Authorized domains.`;
        showMessage(msg, 'error');
      } else if (error.code === 'auth/operation-not-allowed') {
        msg = 'El inicio de sesión con Google no está habilitado en Firebase Authentication (Sign-in method).';
        showMessage(msg, 'error');
      } else if (error.code === 'auth/network-request-failed') {
        msg = 'Error de red al conectar con Google. Revisa tu conexión a internet.';
        showMessage(msg, 'error');
      } else {
        msg = `Error al iniciar con Google (${error.code || 'desconocido'}): ${error.message || 'Intente de nuevo'}`;
        showMessage(msg, 'error');
      }
      setGoogleAuthError(msg);
      console.error('Google Sign-In error:', error);
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogoutCloud = async () => {
    try {
      await firebaseSignOut(auth);
      setBusinessInfo(null);
      setCurrentUser(null);
      setSelectedUserForLogin(null);
      setLoginPin('');
      setShowCloudModal(false);
      setShowLogin(true);
      showMessage('Sesión de la nube cerrada', 'info');
    } catch (error: any) {
      showMessage('Error al cerrar sesión: ' + error.message, 'error');
    }
  };

  const updateSubscription = async (busId: string, daysToAdd: number) => {
    try {
      const busRef = doc(db, 'businesses', busId);
      const business = allBusinesses.find(b => b.id === busId);
      const currentEnd = business?.subscriptionEndDate;
      
      let baseDate = currentEnd ? new Date(currentEnd) : new Date();
      // Si ya está vencido, empezamos desde hoy
      if (baseDate < new Date()) baseDate = new Date();
      
      const newEndDate = new Date(baseDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000);
      
      await updateDoc(busRef, {
        subscriptionEndDate: newEndDate.toISOString(),
        status: 'active'
      });
      
      showMessage(`Suscripción de ${business?.name || 'negocio'} actualizada`, 'success');
    } catch (error: any) {
      showMessage('Error al actualizar: ' + error.message, 'error');
    }
  };

  const setTrialDays = async (busId: string, days: number) => {
    try {
      const busRef = doc(db, 'businesses', busId);
      const business = allBusinesses.find(b => b.id === busId);
      const newEndDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

      await updateDoc(busRef, {
        subscriptionEndDate: newEndDate.toISOString(),
        status: 'trial'
      });

      showMessage(`Prueba de ${days} días asignada a ${business?.name || 'negocio'}`, 'success');
    } catch (error: any) {
      showMessage('Error al actualizar: ' + error.message, 'error');
    }
  };

  const toggleBusinessStatus = async (busId: string, suspend: boolean) => {
    try {
      const busRef = doc(db, 'businesses', busId);
      const business = allBusinesses.find(b => b.id === busId);
      if (suspend) {
        await updateDoc(busRef, { status: 'expired' });
        showMessage(`${business?.name || 'Cuenta'} suspendida`, 'info');
      } else {
        const endDate = business?.subscriptionEndDate ? new Date(business.subscriptionEndDate) : null;
        const isFuture = !!(endDate && !isNaN(endDate.getTime()) && endDate > new Date());
        if (isFuture) {
          await updateDoc(busRef, { status: 'active' });
          showMessage(`${business?.name || 'Cuenta'} reactivada`, 'success');
        } else {
          const newEndDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
          await updateDoc(busRef, {
            status: 'active',
            subscriptionEndDate: newEndDate.toISOString()
          });
          showMessage(`${business?.name || 'Cuenta'} reactivada por 30 días`, 'success');
        }
      }
    } catch (error: any) {
      showMessage('Error al actualizar estado: ' + error.message, 'error');
    }
  };

  const cloudSync = {
    saveProduct: async (p: any) => {
      if (!fbUser || !p) return;
      const docId = String(p.id).replace(/\//g, '_');
      try {
        const payload = buildFirestoreProductPayload(p);
        await setDoc(doc(db, `businesses/${fbUser.uid}/products`, docId), {
          ...payload,
          updatedAt: serverTimestamp()
        });
      } catch (e) {
        handleFirestoreError(e, 'write', `businesses/${fbUser.uid}/products/${docId}`);
      }
    },
    syncProductsBatch: async (items: any[]) => {
      if (!fbUser || !Array.isArray(items) || items.length === 0) return;
      const busId = fbUser.uid;
      try {
        const CHUNK_SIZE = 350;
        for (let i = 0; i < items.length; i += CHUNK_SIZE) {
          const batch = writeBatch(db);
          const slice = items.slice(i, i + CHUNK_SIZE);
          slice.forEach((item) => {
            const docId = String(item.id).replace(/\//g, '_');
            const payload = buildFirestoreProductPayload(item);
            const ref = doc(db, `businesses/${busId}/products`, docId);
            batch.set(ref, { ...payload, updatedAt: serverTimestamp() });
          });
          await batch.commit();
        }
      } catch (e) {
        handleFirestoreError(e, 'write', `businesses/${busId}/products`);
      }
    },
    deleteProduct: async (id: string | number) => {
      if (!fbUser) return;
      const docId = String(id).replace(/\//g, '_');
      try {
        await deleteDoc(doc(db, `businesses/${fbUser.uid}/products`, docId));
      } catch (e) {
        handleFirestoreError(e, 'delete', `businesses/${fbUser.uid}/products/${docId}`);
      }
    },
    saveSale: async (s: any) => {
      if (!fbUser) return;
      try {
        await setDoc(doc(db, `businesses/${fbUser.uid}/sales`, s.id.toString()), s);
      } catch (e) {}
    },
    deleteSale: async (id: string | number) => {
      if (!fbUser) return;
      try {
        await deleteDoc(doc(db, `businesses/${fbUser.uid}/sales`, id.toString()));
      } catch (e) {}
    },
    saveCustomer: async (c: any) => {
      if (!fbUser) return;
      try {
        await setDoc(doc(db, `businesses/${fbUser.uid}/customers`, c.id.toString()), c);
      } catch (e) {}
    },
    deleteCustomer: async (id: string | number) => {
      if (!fbUser) return;
      try {
        await deleteDoc(doc(db, `businesses/${fbUser.uid}/customers`, id.toString()));
      } catch (e) {}
    },
    saveUser: async (u: any) => {
      if (!fbUser) return;
      try {
        await setDoc(doc(db, `businesses/${fbUser.uid}/users`, u.id.toString()), u);
      } catch (e) {}
    },
    deleteUser: async (id: string | number) => {
      if (!fbUser) return;
      try {
        await deleteDoc(doc(db, `businesses/${fbUser.uid}/users`, id.toString()));
      } catch (e) {}
    },
    saveCashOut: async (co: any) => {
      if (!fbUser) return;
      try {
        await setDoc(doc(db, `businesses/${fbUser.uid}/cashouts`, co.id.toString()), co);
      } catch (e) {}
    },
    deleteCashOut: async (id: string | number) => {
      if (!fbUser) return;
      try {
        await deleteDoc(doc(db, `businesses/${fbUser.uid}/cashouts`, id.toString()));
      } catch (e) {}
    },
    saveFinancing: async (f: Financing) => {
      if (!fbUser || !f) return;
      const docId = String(f.id).replace(/\//g, '_');
      try {
        const safeTotal = Math.max(0, Number(f.totalAmount) || 0);
        const safeRemaining = Math.max(0, Number(f.remainingAmount) || 0);
        await setDoc(doc(db, `businesses/${fbUser.uid}/financings`, docId), {
          ...f,
          customerName: String(f.customerName || 'Cliente').slice(0, 200),
          totalAmount: safeTotal,
          remainingAmount: safeRemaining,
          status: f.status || (safeRemaining <= 0.009 ? 'completado' : 'activo')
        });
      } catch (e) {
        handleFirestoreError(e, 'write', `businesses/${fbUser.uid}/financings/${docId}`);
      }
    },
    deleteFinancing: async (id: string | number) => {
      if (!fbUser) return;
      const docId = String(id).replace(/\//g, '_');
      try {
        await deleteDoc(doc(db, `businesses/${fbUser.uid}/financings`, docId));
      } catch (e) {
        handleFirestoreError(e, 'delete', `businesses/${fbUser.uid}/financings/${docId}`);
      }
    }
  };

  const migrateToCloud = async () => {
    if (!fbUser) return;
    const busId = fbUser.uid;
    
    setIsSyncing(true);
    try {
      const batch = writeBatch(db);
      
      // Update business metadata without overwriting subscription fields
      batch.set(doc(db, 'businesses', busId), {
        ownerId: fbUser.uid,
        email: fbUser.email,
        name: ticketConfig.storeName,
        updatedAt: serverTimestamp()
      }, { merge: true });

      // Migrate Products
      productsList.forEach(p => {
        const ref = doc(collection(db, `businesses/${busId}/products`), p.id.toString());
        batch.set(ref, { ...p, updatedAt: serverTimestamp() });
      });

      // Migrate Customers
      customersList.forEach(c => {
        const ref = doc(collection(db, `businesses/${busId}/customers`), c.id.toString());
        batch.set(ref, c);
      });

      // Migrate Users
      usersList.forEach(u => {
        const ref = doc(collection(db, `businesses/${busId}/users`), u.id.toString());
        batch.set(ref, u);
      });

      // Migrate Financings
      financingsList.forEach(f => {
        const ref = doc(collection(db, `businesses/${busId}/financings`), String(f.id).replace(/\//g, '_'));
        batch.set(ref, {
          ...f,
          customerName: String(f.customerName || 'Cliente').slice(0, 200),
          totalAmount: Math.max(0, Number(f.totalAmount) || 0),
          remainingAmount: Math.max(0, Number(f.remainingAmount) || 0)
        });
      });

      // Commit
      await batch.commit();
      showMessage('Datos sincronizados con la nube correctamente', 'success');
    } catch (error: any) {
      console.error(error);
      showMessage('Error al sincronizar: ' + error.message, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const [productsList, setProductsList] = useState(() => {
    try {
      const saved = localStorage.getItem('yg_products');
      const parsed = saved ? JSON.parse(saved) : PRODUCTS;
      return Array.isArray(parsed) ? deduplicateProducts(parsed) : PRODUCTS;
    } catch {
      return PRODUCTS;
    }
  });
  const [departments, setDepartments] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('yg_departments');
      const parsed = saved ? JSON.parse(saved) : ['Sin Departamento'];
      return Array.isArray(parsed) ? parsed : ['Sin Departamento'];
    } catch {
      return ['Sin Departamento'];
    }
  });
  const [salesHistory, setSalesHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('yg_sales');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [promotionsList, setPromotionsList] = useState<Promotion[]>(() => {
    try {
      const saved = localStorage.getItem('yg_promotions');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [customersList, setCustomersList] = useState<Customer[]>(() => {
    try {
      const saved = localStorage.getItem('yg_customers');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [financingsList, setFinancingsList] = useState<Financing[]>(() => {
    try {
      const saved = localStorage.getItem('yg_financings');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [salesSearchTerm, setSalesSearchTerm] = useState('');
  const [salesDateFilter, setSalesDateFilter] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSaleDetail, setSelectedSaleDetail] = useState<Sale | null>(null);

  const [cashOutsList, setCashOutsList] = useState<CashOut[]>(() => {
    try {
      const saved = localStorage.getItem('yg_cash_outs');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const cashOutCategories = ['Servicios (Luz/Agua)', 'Distribuidores', 'Nómina', 'Gastos Menores', 'Reparaciones', 'Otros'];

  const getLocalDateString = (d: Date = new Date()) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getStartOfLocalDayIso = (dateStr?: string) => {
    if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-').map(Number);
      return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).toISOString();
  };

  const getEndOfLocalDayIso = (dateStr?: string) => {
    if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-').map(Number);
      return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString();
  };

  const formatShiftDateTime = (iso?: string | null) => {
    if (!iso) return 'N/A';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return 'N/A';
    return d.toLocaleString('es-DO', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatShiftTimeOnly = (iso?: string | null) => {
    if (!iso) return '--:--';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '--:--';
    return d.toLocaleTimeString('es-DO', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const [currentView, setCurrentView] = useState('ventas');
  const [corteDate, setCorteDate] = useState(() => getLocalDateString());
  const [activeShiftStart, setActiveShiftStart] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('yg_shift_start');
      if (saved && !isNaN(new Date(saved).getTime())) return saved;
    } catch {}
    return getStartOfLocalDayIso();
  });
  const [closedShifts, setClosedShifts] = useState<ClosedShift[]>(() => {
    try {
      const saved = localStorage.getItem('yg_closed_shifts');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [selectedShiftFilter, setSelectedShiftFilter] = useState<string>('active');
  const [corteLiveNow, setCorteLiveNow] = useState<string>(() => new Date().toISOString());
  const [showFinishShiftModal, setShowFinishShiftModal] = useState(false);
  const [finishShiftCutoffTime, setFinishShiftCutoffTime] = useState<string | null>(null);
  const [switchCashierAfterFinish, setSwitchCashierAfterFinish] = useState(true);
  const [skipAutoLoginOnce, setSkipAutoLoginOnce] = useState(false);
  const [abonoMethod, setAbonoMethod] = useState('efectivo');
  const [initialCash, setInitialCash] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('yg_initial_cash');
      const parsed = saved ? parseFloat(saved) : 0;
      return isNaN(parsed) ? 0 : parsed;
    } catch {
      return 0;
    }
  });
  const [usdRate, setUsdRate] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('yg_usd_rate');
      const parsed = saved ? parseFloat(saved) : 58.5;
      return isNaN(parsed) ? 58.5 : parsed;
    } catch {
      return 58.5;
    }
  });

  const [ticketConfig, setTicketConfig] = useState(() => {
    const defaultTicket = {
      storeName: 'Y.G Facturación',
      address: 'Calle Principal #123, Sector Centro',
      phone: '809-555-0123',
      rnc: '101-23456-7',
      website: 'www.ygmarket.com',
      message: '¡Gracias por su compra!',
      showLogo: true,
      logo: 'https://picsum.photos/seed/shop/200/200',
      printSize: '80mm',
      openDrawerOnPrint: true,
      fontFamily: '"Inter", sans-serif',
      isBold: false,
      fontSize: 'base',
      taxName: 'ITBIS',
      taxRate: 18,
      taxIdLabel: 'RNC'
    };
    try {
      const saved = localStorage.getItem('yg_ticket_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        return (parsed && typeof parsed === 'object') ? { ...defaultTicket, ...parsed } : defaultTicket;
      }
      return defaultTicket;
    } catch {
      return defaultTicket;
    }
  });

  const taxName = String(ticketConfig.taxName ?? 'ITBIS').trim() || 'ITBIS';
  const taxRate = Number.isFinite(Number(ticketConfig.taxRate)) ? Math.max(0, Math.min(100, Number(ticketConfig.taxRate))) : 18;
  const taxIdLabel = String(ticketConfig.taxIdLabel ?? 'RNC').trim() || 'RNC';

  useEffect(() => {
    localStorage.setItem('yg_ticket_config', JSON.stringify(ticketConfig));
  }, [ticketConfig]);

  const [cashDenominations, setCashDenominations] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('yg_denominations');
      return saved ? JSON.parse(saved) : {
        '2000': 0, '1000': 0, '500': 0, '200': 0, '100': 0, '50': 0, '25': 0, '10': 0, '5': 0, '1': 0
      };
    } catch {
      return { '2000': 0, '1000': 0, '500': 0, '200': 0, '100': 0, '50': 0, '25': 0, '10': 0, '5': 0, '1': 0 };
    }
  });

  useEffect(() => {
    localStorage.setItem('yg_denominations', JSON.stringify(cashDenominations));
  }, [cashDenominations]);

  const [backupConfig, setBackupConfig] = useState(() => {
    try {
      const saved = localStorage.getItem('yg_backup_config');
      const parsed = saved ? JSON.parse(saved) : { autoBackup: true, backupInterval: 30 };
      return (parsed && typeof parsed === 'object') ? parsed : { autoBackup: true, backupInterval: 30 };
    } catch {
      return { autoBackup: true, backupInterval: 30 };
    }
  });

  useEffect(() => {
    localStorage.setItem('yg_backup_config', JSON.stringify(backupConfig));
  }, [backupConfig]);

  useEffect(() => {
    localStorage.setItem('yg_initial_cash', initialCash.toString());
  }, [initialCash]);

  useEffect(() => {
    localStorage.setItem('yg_shift_start', activeShiftStart);
  }, [activeShiftStart]);

  useEffect(() => {
    try {
      localStorage.setItem('yg_closed_shifts', JSON.stringify(closedShifts));
    } catch (e) {
      console.error('LocalStorage save error (closedShifts):', e);
    }
  }, [closedShifts]);

  useEffect(() => {
    if (currentView !== 'corte' || showFinishShiftModal) return;
    setCorteLiveNow(new Date().toISOString());
    const interval = setInterval(() => {
      setCorteLiveNow(new Date().toISOString());
    }, 15000);
    return () => clearInterval(interval);
  }, [currentView, showFinishShiftModal, salesHistory, cashOutsList, financingsList]);

  useEffect(() => {
    localStorage.setItem('yg_usd_rate', usdRate.toString());
  }, [usdRate]);

  // Sistema de Idiomas / Multilenguaje
  const [currentLanguage, setCurrentLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('yg_language') as Language;
      if (saved && (saved === 'es' || saved === 'en' || saved === 'fr' || saved === 'pt')) {
        return saved;
      }
      const navLang = navigator.language?.toLowerCase() || '';
      if (navLang.startsWith('en')) return 'en';
      if (navLang.startsWith('fr')) return 'fr';
      if (navLang.startsWith('pt')) return 'pt';
      return 'es';
    } catch {
      return 'es';
    }
  });

  const handleSetLanguage = (lang: Language) => {
    setCurrentLanguage(lang);
    localStorage.setItem('yg_language', lang);
    const langObj = LANGUAGES.find(l => l.code === lang);
    showMessage(`Idioma: ${langObj?.nativeName || lang}`, 'info');
  };

  const t = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);

  const [ventasDisplayMode, setVentasDisplayMode] = useState<'search' | 'quick'>('quick');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('Todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [paidAmount, setPaidAmount] = useState<string>('');
  const [usdPaidAmount, setUsdPaidAmount] = useState<string>('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [useItbis, setUseItbis] = useState(true);
  const [tipPercentage, setTipPercentage] = useState<number>(0);
  const [productSuccess, setProductSuccess] = useState(false);
  const [productError, setProductError] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<{type: 'success' | 'error', message: string} | null>(null);
  const [editingPriceId, setEditingPriceId] = useState<string | number | null>(null);
  const [editingQuantityId, setEditingQuantityId] = useState<string | number | null>(null);
  const [tempPrice, setTempPrice] = useState<string>('');
  const [tempQuantity, setTempQuantity] = useState<string>('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [globalMessage, setGlobalMessage] = useState<{type: 'success' | 'error' | 'info', text: string} | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{text: string, onConfirm: () => void} | null>(null);
  const [isScaleConnected, setIsScaleConnected] = useState(false);
  const [currentScaleWeight, setCurrentScaleWeight] = useState<number>(0);
  const [scalePort, setScalePort] = useState<any>(null);
  const [productPendingWeight, setProductPendingWeight] = useState<any>(null);
  const [showHoldDialog, setShowHoldDialog] = useState(false);
  const [holdAccountName, setHoldAccountName] = useState('');
  const [viewingQuotation, setViewingQuotation] = useState<Quotation | null>(null);
  const [quotationSearchTerm, setQuotationSearchTerm] = useState('');

  const [isDemoMode, setIsDemoMode] = useState(false);
  const [openAccounts, setOpenAccounts] = useState<OpenAccount[]>(() => {
    try {
      const saved = localStorage.getItem('yg_open_accounts');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [nextTurnNumber, setNextTurnNumber] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('yg_next_turn_number');
      if (saved) {
        const parsed = parseInt(saved);
        return isNaN(parsed) ? 1 : parsed;
      }
      return 1;
    } catch {
      return 1;
    }
  });

  const [quotationsList, setQuotationsList] = useState<Quotation[]>(() => {
    try {
      const saved = localStorage.getItem('yg_quotations');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('yg_quotations', JSON.stringify(quotationsList));
    } catch (e) {
      console.error("LocalStorage save error (quotations):", e);
    }
  }, [quotationsList]);

  useEffect(() => {
    try {
      localStorage.setItem('yg_open_accounts', JSON.stringify(openAccounts));
    } catch (e) {
      console.error("LocalStorage save error (open_accounts):", e);
    }
  }, [openAccounts]);

  useEffect(() => {
    localStorage.setItem('yg_next_turn_number', (Number(nextTurnNumber) || 1).toString());
  }, [nextTurnNumber]);

  const [usersList, setUsersList] = useState<AppUser[]>(() => {
    try {
      const saved = localStorage.getItem('yg_users');
      const parsed = saved ? JSON.parse(saved) : [DEFAULT_ADMIN];
      return Array.isArray(parsed) ? parsed : [DEFAULT_ADMIN];
    } catch {
      return [DEFAULT_ADMIN];
    }
  });

  const [employeesList, setEmployeesList] = useState<Employee[]>(() => {
    try {
      const saved = localStorage.getItem('yg_employees');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [employeeAreas, setEmployeeAreas] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('yg_employee_areas');
      const parsed = saved ? JSON.parse(saved) : ['Caja', 'Ventas', 'Almacén', 'Cocina', 'Delivery', 'Administración'];
      return Array.isArray(parsed) ? parsed : ['Caja', 'Ventas', 'Almacén', 'Cocina', 'Delivery', 'Administración'];
    } catch {
      return ['Caja', 'Ventas', 'Almacén', 'Cocina', 'Delivery', 'Administración'];
    }
  });

  const [userSubTab, setUserSubTab] = useState<'usuarios' | 'personal'>('usuarios');
  const [showEmployeeDialog, setShowEmployeeDialog] = useState(false);
  const [employeeMode, setEmployeeMode] = useState<'nuevo' | 'editar'>('nuevo');
  const [employeeForm, setEmployeeForm] = useState<Employee>({
    id: 0,
    name: '',
    phone: '',
    address: '',
    photo: null,
    area: 'Caja',
    active: true
  });

  useEffect(() => {
    localStorage.setItem('yg_employees', JSON.stringify(employeesList));
  }, [employeesList]);

  useEffect(() => {
    localStorage.setItem('yg_employee_areas', JSON.stringify(employeeAreas));
  }, [employeeAreas]);

  const [employeeSearch, setEmployeeSearch] = useState('');
  const [selectedAreaFilter, setSelectedAreaFilter] = useState('Todos');
  const [showAreaManager, setShowAreaManager] = useState(false);
  const [newAreaName, setNewAreaName] = useState('');

  const filteredEmployees = useMemo(() => {
    return employeesList.filter((emp) => {
      const nameMatch = (emp.name || '').toLowerCase().includes(employeeSearch.toLowerCase());
      const phoneMatch = (emp.phone || '').toLowerCase().includes(employeeSearch.toLowerCase());
      const addressMatch = (emp.address || '').toLowerCase().includes(employeeSearch.toLowerCase());
      const matchSearch = nameMatch || phoneMatch || addressMatch;
      const matchArea = selectedAreaFilter === 'Todos' || emp.area === selectedAreaFilter;
      return matchSearch && matchArea;
    });
  }, [employeesList, employeeSearch, selectedAreaFilter]);

  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLogin, setShowLogin] = useState(true);
  const [selectedUserForLogin, setSelectedUserForLogin] = useState<AppUser | null>(null);
  const [loginPin, setLoginPin] = useState('');
  const [showUserDialog, setShowUserDialog] = useState(false);
  const [userMode, setUserMode] = useState<'nuevo' | 'editar'>('nuevo');
  const [userForm, setUserForm] = useState<AppUser>({
    id: 0,
    name: '',
    username: '',
    pin: '',
    role: 'cajero',
    active: true,
    permissions: {
      canManageProducts: false,
      canManageInventory: false,
      canManageCustomers: true,
      canViewSales: false,
      canDeleteSales: false,
      canViewFinances: false,
      canPerformCorte: false,
      canManageSettings: false,
      canManageUsers: false,
      canManageSalidas: true,
      canEditPrices: false,
    }
  });

  const loadDemoData = () => {
    // Verificar período de prueba de 15 días
    const demoStartDate = localStorage.getItem('yg_demo_start_date');
    const today = new Date();

    if (demoStartDate) {
      const start = new Date(demoStartDate);
      const diffTime = Math.abs(today.getTime() - start.getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays >= 3650) {
        setGlobalMessage({
          type: 'error',
          text: 'Su período de prueba de 3650 días ha vencido. Contacte a soporte al 829-892-5070 para adquirir la licencia completa.'
        });
        return;
      }
    } else {
      // Primera vez que entra a la demo, guardamos la fecha
      localStorage.setItem('yg_demo_start_date', today.toISOString());
    }

    // Demo Products
    const demoProducts: Product[] = [
      { id: 101, name: 'Refresco Coca Cola 2L', price: 125, costPrice: 95, barcode: '7441001', stock: 45, minStock: 10, category: 'Bebidas', useInventory: true, department: 'Abarrotes', image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&q=80&w=400' },
      { id: 102, name: 'Arroz Selecto 5lb', price: 185, costPrice: 150, barcode: '7441002', stock: 30, minStock: 5, category: 'Comestibles', useInventory: true, department: 'Abarrotes', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=400' },
      { id: 103, name: 'Aceite de Oliva 500ml', price: 450, costPrice: 380, barcode: '7441003', stock: 12, minStock: 3, category: 'Comestibles', useInventory: true, department: 'Abarrotes', image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=400' },
      { id: 104, name: 'Pringles Original', price: 145, costPrice: 110, barcode: '7441004', stock: 24, minStock: 6, category: 'Snacks', useInventory: true, department: 'Pasillo 4', image: 'https://images.unsplash.com/photo-1566478489297-f6963f93121c?auto=format&fit=crop&q=80&w=400' },
      { id: 105, name: 'Detergente en Polvo 1kg', price: 95, costPrice: 70, barcode: '7441005', stock: 50, minStock: 10, category: 'Limpieza', useInventory: true, department: 'Hogar', image: 'https://images.unsplash.com/photo-1584622781564-1d9876a13d00?auto=format&fit=crop&q=80&w=400' },
      { id: 106, name: 'Leche Entera 1L', price: 75, costPrice: 60, barcode: '7441006', stock: 20, minStock: 4, category: 'Lácteos', useInventory: true, department: 'Refrigerados', image: 'https://images.unsplash.com/photo-1550583724-125581cc2532?auto=format&fit=crop&q=80&w=400' },
      { id: 107, name: 'Queso Cheddar 1lb', price: 320, costPrice: 260, barcode: '7441007', stock: 8, minStock: 2, category: 'Lácteos', useInventory: true, department: 'Refrigerados', image: 'https://images.unsplash.com/photo-1618164435735-413d3b066c9a?auto=format&fit=crop&q=80&w=400' },
      { id: 108, name: 'Café Molido 1lb', price: 225, costPrice: 180, barcode: '7441008', stock: 15, minStock: 5, category: 'Bebidas', useInventory: true, department: 'Abarrotes', image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&q=80&w=400' },
      { id: 109, name: 'Pasta de Dientes', price: 85, costPrice: 60, barcode: '7441009', stock: 35, minStock: 8, category: 'Cuidado Personal', useInventory: true, department: 'Hogar', image: 'https://images.unsplash.com/photo-1559591961-fcd84f67691d?auto=format&fit=crop&q=80&w=400' },
      { id: 110, name: 'Jabón en Barra', price: 45, costPrice: 30, barcode: '7441010', stock: 60, minStock: 12, category: 'Cuidado Personal', useInventory: true, department: 'Hogar', image: 'https://images.unsplash.com/photo-1600857062241-98e5dba7f214?auto=format&fit=crop&q=80&w=400' }
    ];

    // Demo Customers
    const demoCustomers: Customer[] = [
      { id: 201, name: 'Juan Pérez', phone: '809-555-0101', email: 'juan@example.com', address: 'Av. Winston Churchill #12, DN', rnc: '101010101', points: 150, balance: 0, createdAt: new Date().toISOString() },
      { id: 202, name: 'María Rodríguez', phone: '829-555-0202', email: 'maria@example.com', address: 'C/ El Sol #45, Santiago', rnc: '', points: 85, balance: 500, createdAt: new Date().toISOString() }
    ];

    // Generate 7 days of sales
    const demoSales: Sale[] = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(today.getDate() - i);
        const dailySalesCount = 3 + Math.floor(Math.random() * 5);
        
        for (let j = 0; j < dailySalesCount; j++) {
            const randomProd = demoProducts[Math.floor(Math.random() * demoProducts.length)];
            const qty = 1 + Math.floor(Math.random() * 3);
            const subtotal = randomProd.price * qty;
            const itbis = subtotal * (taxRate / 100);
            const total = subtotal + itbis;
            
            demoSales.push({
                id: Date.now() + i * 1000 + j,
                items: [{ ...randomProd, quantity: qty }],
                subtotal,
                discount: 0,
                itbis,
                taxName,
                taxRate,
                tipAmount: 0,
                total,
                date: date.toISOString(),
                paymentMethod: 'efectivo',
                cashier: 'Administrador Demo',
                customerId: Math.random() > 0.5 ? 201 : null,
                status: 'completada' as const,
                usdInfo: { rate: 60, received: 0, changeDop: 0 }
            });
        }
    }

    if (productsList.length === 0) setProductsList(demoProducts);
    if (customersList.length === 0) setCustomersList(demoCustomers);
    if (salesHistory.length === 0) setSalesHistory(demoSales);
    
    setIsDemoMode(true);
    setCurrentUser(usersList[0]); // Log in as admin
    setShowLogin(false);
    showMessage('Datos Demo cargados correctamente. ¡Explora el sistema!', 'success');
  };

  const handleLogin = (user: AppUser, pin: string) => {
    // Verificar período de prueba de 3650 días si no está en la nube
    if (!fbUser) {
      const demoStartDate = localStorage.getItem('yg_demo_start_date');
      if (demoStartDate) {
        const start = new Date(demoStartDate);
        const diffDays = Math.floor(Math.abs(Date.now() - start.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays >= 3650) {
          setGlobalMessage({
            type: 'error',
            text: 'Su período de prueba local de 3650 días ha vencido. Inicie sesión en la NUBE o contacte a soporte al 829-892-5070.'
          });
          return;
        }
      }
    }

    if (user.pin === pin) {
      setSkipAutoLoginOnce(false);
      setCurrentUser(user);
      setShowLogin(false);
      setSelectedUserForLogin(null);
      setLoginPin('');
      showMessage(`Bienvenido, ${user.name}`, 'success');
    } else {
      showMessage('PIN Incorrecto', 'error');
      setLoginPin('');
    }
  };

  const handleSwitchUser = () => {
    setSkipAutoLoginOnce(true);
    setSelectedUserForLogin(null);
    setLoginPin('');
    setShowLogin(true);
  };

  const handleLogout = () => {
    setConfirmDialog({
      text: '¿Deseas cerrar la sesión actual?',
      onConfirm: () => {
        handleAutoBackup();
        setSkipAutoLoginOnce(true);
        setCurrentUser(null);
        setShowLogin(true);
        setCurrentView('ventas');
        showMessage('Sesión cerrada y respaldo guardado', 'info');
      }
    });
  };

  const saveUser = () => {
    if (!userForm.name || !userForm.username || !userForm.pin) {
      showMessage('Complete todos los campos obligatorios', 'error');
      return;
    }

    let finalUser = { ...userForm };
    if (finalUser.role === 'admin') {
      const allOn = Object.keys(finalUser.permissions).reduce((acc, k) => ({ ...acc, [k]: true }), {});
      finalUser.permissions = allOn as any;
    }

    if (userMode === 'nuevo') {
      const newUser = { ...finalUser, id: Date.now() };
      setUsersList(prev => [...prev, newUser]);
      cloudSync.saveUser(newUser);
      showMessage('Usuario creado con éxito', 'success');
    } else {
      setUsersList(prev => prev.map(u => u.id === finalUser.id ? finalUser : u));
      cloudSync.saveUser(finalUser);
      // Si el usuario editado es el actual, actualizar la sesión
      if (currentUser && currentUser.id === finalUser.id) {
        setCurrentUser(finalUser);
      }
      showMessage('Usuario actualizado con éxito', 'success');
    }
    setShowUserDialog(false);
  };

  const deleteUser = (userId: number) => {
    const userToDelete = usersList.find(u => u.id === userId);
    if (!userToDelete) return;

    if (userToDelete.role === 'admin') {
      showMessage('Por razones de seguridad, los usuarios con rol de Administrador no pueden ser eliminados.', 'error');
      return;
    }

    if (currentUser && currentUser.id === userId) {
      showMessage('No puedes eliminar tu propio usuario mientras estás en sesión.', 'error');
      return;
    }

    setConfirmDialog({
      text: `¿Estás seguro de que deseas ELIMINAR permanentemente al usuario "${userToDelete.name}"? Esta acción no se puede deshacer.`,
      onConfirm: () => {
        setUsersList(prev => prev.filter(u => u.id !== userId));
        cloudSync.deleteUser(userId);
        showMessage('Usuario eliminado correctamente', 'success');
      }
    });
  };

  const saveEmployee = () => {
    if (!employeeForm.name) {
      showMessage('El nombre del empleado es obligatorio', 'error');
      return;
    }

    if (employeeMode === 'nuevo') {
      const newEmployee = { ...employeeForm, id: Date.now() };
      setEmployeesList(prev => [...prev, newEmployee]);
      showMessage('Empleado registrado con éxito', 'success');
    } else {
      setEmployeesList(prev => prev.map(emp => emp.id === employeeForm.id ? employeeForm : emp));
      showMessage('Empleado actualizado con éxito', 'success');
    }
    setShowEmployeeDialog(false);
  };

  const deleteEmployee = (employeeId: number) => {
    const emp = employeesList.find(e => e.id === employeeId);
    if (!emp) return;

    setConfirmDialog({
      text: `¿Estás seguro de que deseas eliminar al empleado "${emp.name}" del personal de trabajo?`,
      onConfirm: () => {
        setEmployeesList(prev => prev.filter(e => e.id !== employeeId));
        showMessage('Empleado eliminado del personal de trabajo', 'success');
      }
    });
  };

  useEffect(() => {
    localStorage.setItem('yg_users', JSON.stringify(usersList));
  }, [usersList]);

  const showMessage = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setGlobalMessage({ type, text });
    setTimeout(() => setGlobalMessage(null), 3000);
  };

  const handleExportBackup = () => {
    const backupData = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      products: productsList,
      departments: departments,
      sales: salesHistory,
      promotions: promotionsList,
      customers: customersList,
      financings: financingsList,
      cashOuts: cashOutsList,
      initialCash: initialCash,
      activeShiftStart: activeShiftStart,
      closedShifts: closedShifts,
      usdRate: usdRate,
      ticketConfig: ticketConfig,
      denominations: cashDenominations,
      users: usersList,
      employees: employeesList,
      employeeAreas: employeeAreas
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_ygmarket_${getLocalDateString()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showMessage('Copia de datos exportada con éxito', 'success');
  };

  // Auto-login app user after cloud sync completes (skipped during manual cashier switch)
  useEffect(() => {
    if (fbUser && showLogin && !skipAutoLoginOnce) {
      if (currentUser) {
        setShowLogin(false);
        return;
      }

      // Probar selección inmediata si hay usuarios, o esperar un poco para sincronización
      const selectUser = () => {
        const admin = usersList.find(u => u.role === 'admin' && u.active) || usersList[0] || DEFAULT_ADMIN;
        if (admin) {
          console.log("Auto-login detectado para:", admin.name);
          setCurrentUser(admin);
          setShowLogin(false);
          showMessage(`Bienvenido, ${admin.name}`, 'success');
        }
      };

      if (usersList.length > 0) {
        selectUser();
      } else {
        const timer = setTimeout(selectUser, 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [fbUser, currentUser, usersList, showLogin, skipAutoLoginOnce]);

  const handleAutoBackup = async () => {
    const backupData = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      products: productsList,
      departments: departments,
      sales: salesHistory,
      promotions: promotionsList,
      customers: customersList,
      financings: financingsList,
      cashOuts: cashOutsList,
      initialCash: initialCash,
      activeShiftStart: activeShiftStart,
      closedShifts: closedShifts,
      usdRate: usdRate,
      ticketConfig: ticketConfig,
      denominations: cashDenominations,
      users: usersList,
      employees: employeesList,
      employeeAreas: employeeAreas
    };

    try {
      const response = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backupData)
      });
      
      const contentType = response.headers.get("content-type");
      if (response.ok && contentType && contentType.includes("application/json")) {
        const result = await response.json();
        if (result.success) {
          showMessage('Cierre realizado y copia guardada en el servidor con éxito', 'success');
        } else {
          throw new Error(result.error || 'Respuesta del servidor sin éxito');
        }
      } else {
        const errorText = await response.text();
        console.warn("Backup server error response (handled as local fallback):", errorText);
        throw new Error(`Servidor inaccesible o error de tamaño.`);
      }
    } catch (error) {
      console.warn("Auto-backup server sync bypassed or limit exceeded. Storing a local backup as fallback instead. Error:", error);
      
      try {
        // Safe localStorage fallback
        localStorage.setItem('yg_last_auto_backup', JSON.stringify(backupData));
        showMessage('Cierre realizado y copia de seguridad guardada localmente con éxito', 'success');
      } catch (localErr) {
        console.error("Critical: LocalStorage backup failed:", localErr);
        showMessage('Cierre de caja finalizado con éxito', 'success');
      }
    }
  };

  const handleImportBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        
        if (!data.products || !data.sales || !data.customers) {
          throw new Error('El archivo no parece ser un respaldo válido de Y.G Facturación');
        }

        setConfirmDialog({
          text: '¿Estás seguro de que deseas restaurar este respaldo? Se sobrescribirán todos los datos actuales.',
          onConfirm: () => {
            if (data.products) {
              const deduped = deduplicateProducts(data.products);
              setProductsList(deduped);
              cloudSync.syncProductsBatch(deduped);
            }
            if (data.departments) setDepartments(data.departments);
            if (data.sales) setSalesHistory(data.sales);
            if (data.promotions) setPromotionsList(data.promotions);
            if (data.customers) setCustomersList(data.customers);
            if (data.financings) setFinancingsList(data.financings);
            if (data.cashOuts) setCashOutsList(data.cashOuts);
            if (data.initialCash !== undefined) setInitialCash(data.initialCash);
            if (data.activeShiftStart) setActiveShiftStart(data.activeShiftStart);
            if (Array.isArray(data.closedShifts)) setClosedShifts(data.closedShifts);
            if (data.usdRate !== undefined) setUsdRate(data.usdRate);
            if (data.ticketConfig) setTicketConfig(data.ticketConfig);
            if (data.denominations) setCashDenominations(data.denominations);
            if (data.users && Array.isArray(data.users)) setUsersList(data.users);
            if (data.employees && Array.isArray(data.employees)) setEmployeesList(data.employees);
            if (data.employeeAreas && Array.isArray(data.employeeAreas)) setEmployeeAreas(data.employeeAreas);

            showMessage('Copia de datos restaurada con éxito', 'success');
          }
        });
      } catch (error) {
        showMessage('Error al leer el archivo de respaldo', 'error');
        console.error(error);
      }
    };
    reader.readAsText(file);
    // Clear input
    event.target.value = '';
  };

  const handleConnectScale = async () => {
    if (!('serial' in navigator)) {
      setConfirmDialog({
        text: 'Navegador no compatible con Básculas (Web Serial API). ¿Desea activar el MODO SIMULACIÓN para realizar pruebas?',
        onConfirm: () => {
          setIsScaleConnected(true);
          setCurrentScaleWeight(1.25);
          showMessage('Modo Simulación de Báscula activado', 'info');
        }
      });
      return;
    }

    try {
      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: 9600 });
      setScalePort(port);
      setIsScaleConnected(true);
      showMessage('Báscula conectada correctamente', 'success');

      const textDecoder = new TextDecoder();
      const reader = port.readable.getReader();
      
      const read = async () => {
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            const text = textDecoder.decode(value);
            const weightMatch = text.match(/[-+]?\d*\.\d+|\d+/);
            if (weightMatch) {
              setCurrentScaleWeight(parseFloat(weightMatch[0]));
            }
          }
        } catch (err) {
          console.error("Scale read error:", err);
          setIsScaleConnected(false);
          setScalePort(null);
        } finally {
          reader.releaseLock();
        }
      };

      read();
    } catch (e) {
      console.error("Connection error:", e);
      showMessage('Error al conectar con la báscula o cancelado', 'error');
    }
  };

  const calculateSaleProfitBreakdown = (sale: any) => {
    if (!sale || sale.status === 'cancelada' || sale.status === 'devuelta') {
      return { grossSales: 0, totalCost: 0, discount: 0, netProfit: 0 };
    }
    const items = Array.isArray(sale.items) ? sale.items : [];
    let itemsRevenue = 0;
    let itemsCost = 0;

    items.forEach((item: any) => {
      const qty = Number(item.quantity || 0);
      const sellPrice = Number(item.price || 0);
      let unitCost = Number(item.costPrice || 0);
      if (unitCost <= 0 && item.id !== undefined) {
        const matched = productsList.find(
          (p) => String(p.id) === String(item.id) || (item.barcode && p.barcode && String(p.barcode) === String(item.barcode))
        );
        if (matched) {
          unitCost = Number(matched.costPrice || 0);
        }
      }
      itemsRevenue += sellPrice * qty;
      itemsCost += unitCost * qty;
    });

    const discount = Number(sale.discount || 0);
    const grossSales = Number(sale.subtotal ?? Math.max(0, itemsRevenue - discount));
    const netProfit = (itemsRevenue - itemsCost) - discount;

    return {
      grossSales,
      totalCost: itemsCost,
      discount,
      netProfit
    };
  };

  const activeCorteRange = useMemo(() => {
    const todayStr = getLocalDateString();
    const currentCashier = currentUser?.name || currentUser?.username || 'Cajero';

    if (selectedShiftFilter === 'active' && corteDate === todayStr) {
      const endIso = (showFinishShiftModal && finishShiftCutoffTime) ? finishShiftCutoffTime : corteLiveNow;
      return {
        mode: 'active' as const,
        startIso: activeShiftStart,
        endIso,
        cashier: currentCashier,
        label: 'Turno Activo',
        baseCash: initialCash
      };
    }

    if (selectedShiftFilter !== 'all_day' && selectedShiftFilter !== 'active') {
      const foundClosed = closedShifts.find((sh) => String(sh.id) === String(selectedShiftFilter));
      if (foundClosed) {
        return {
          mode: 'closed' as const,
          startIso: foundClosed.startTime,
          endIso: foundClosed.endTime,
          cashier: foundClosed.cashier,
          label: 'Turno Cerrado',
          baseCash: foundClosed.initialCash
        };
      }
    }

    return {
      mode: 'all_day' as const,
      startIso: getStartOfLocalDayIso(corteDate),
      endIso: getEndOfLocalDayIso(corteDate),
      cashier: corteDate === todayStr ? currentCashier : 'Todos los turnos',
      label: 'Día Completo',
      baseCash: initialCash
    };
  }, [selectedShiftFilter, corteDate, activeShiftStart, showFinishShiftModal, finishShiftCutoffTime, corteLiveNow, closedShifts, currentUser, initialCash]);

  const computeCorteReportData = (startIso: string, endIso: string, cashierName: string, label: string, baseCashAmount: number) => {
    const startMs = new Date(startIso).getTime();
    const endMs = new Date(endIso).getTime();
    const isInRange = (isoStr?: string) => {
      if (!isoStr) return false;
      const t = new Date(isoStr).getTime();
      return !isNaN(t) && t >= startMs && t <= endMs;
    };

    const validSalesInRange = salesHistory.filter(
      (s: any) => s && s.status !== 'cancelada' && s.status !== 'devuelta' && isInRange(s.date)
    );

    const incomeFromSales = validSalesInRange
      .map((s: any) => ({
        id: s.id,
        date: s.date,
        amount: s.paymentMethod === 'financiamiento' ? 0 : Number(s.total || 0),
        totalSale: Number(s.total || 0),
        method: s.paymentMethod,
        type: 'Venta' as const,
        customer: customersList.find(c => c.id === s.customerId)?.name || 'Venta Mostrador',
        note: (Array.isArray(s.items) ? s.items.length : 0) + ' artículos',
        transferInfo: s.transferInfo,
        cardInfo: s.cardInfo,
        isExpense: false
      }))
      .filter(tx => tx.method !== 'financiamiento' || tx.amount > 0);

    const financingPayments: any[] = [];
    financingsList.forEach(f => {
      (f.payments || []).forEach(p => {
        if (isInRange(p.date)) {
          financingPayments.push({
            id: p.id,
            date: p.date,
            amount: Number(p.amount || 0),
            method: p.method || 'efectivo',
            type: 'Abono / Enganche' as const,
            customer: f.customerName,
            note: p.note,
            isExpense: false
          });
        }
      });
    });

    const rangeCashOuts = cashOutsList
      .filter(co => isInRange(co.date))
      .map(co => ({
        id: co.id,
        date: co.date,
        amount: Number(co.amount || 0),
        method: 'efectivo',
        type: 'Salida de Dinero' as const,
        customer: co.category,
        note: co.description,
        isExpense: true
      }));

    const transactions = [
      ...incomeFromSales,
      ...financingPayments,
      ...rangeCashOuts
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const summary = {
      cash: 0,
      card: 0,
      transfer: 0,
      dolares: 0,
      total: 0,
      expenses: 0
    };

    transactions.forEach(tx => {
      if (tx.isExpense) {
        summary.cash -= tx.amount;
        summary.expenses += tx.amount;
        summary.total -= tx.amount;
        return;
      }
      const method = (tx.method || '').toLowerCase();
      if (method === 'efectivo' || method === 'cash') summary.cash += tx.amount;
      else if (method === 'tarjeta' || method === 'card') summary.card += tx.amount;
      else if (method === 'transferencia' || method === 'transfer') summary.transfer += tx.amount;
      else if (method === 'dolares') summary.dolares += tx.amount;
      summary.total += tx.amount;
    });

    const deptBreakdown: { [key: string]: { totalSales: number; totalQty: number } } = {};
    const empBreakdown: { [key: string]: { totalSales: number; totalTurns: number; totalQty: number; items: { [itemName: string]: number } } } = {};

    let shiftGrossSales = 0;
    let shiftTotalCost = 0;
    let shiftDiscounts = 0;
    let shiftNetProfit = 0;
    let shiftCollectedSales = 0;

    validSalesInRange.forEach((sale: any) => {
      const breakdown = calculateSaleProfitBreakdown(sale);
      shiftGrossSales += breakdown.grossSales;
      shiftTotalCost += breakdown.totalCost;
      shiftDiscounts += breakdown.discount;
      shiftNetProfit += breakdown.netProfit;
      shiftCollectedSales += Number(sale.total || 0);

      const items = Array.isArray(sale.items) ? sale.items : [];
      items.forEach((item: any) => {
        const itemProduct = productsList.find(p => String(p.id) === String(item.id));
        const dept = itemProduct?.department || itemProduct?.category || item.category || item.department || 'Sin Departamento';
        if (!deptBreakdown[dept]) deptBreakdown[dept] = { totalSales: 0, totalQty: 0 };
        const q = Number(item.quantity || 0);
        const p = Number(item.price || 0);
        deptBreakdown[dept].totalSales += p * q;
        deptBreakdown[dept].totalQty += q;
      });

      if (sale.employeeName) {
        const empName = sale.employeeName.trim();
        if (!empBreakdown[empName]) {
          empBreakdown[empName] = { totalSales: 0, totalTurns: 0, totalQty: 0, items: {} };
        }
        empBreakdown[empName].totalTurns += 1;
        empBreakdown[empName].totalSales += Number(sale.total || 0);
        items.forEach((item: any) => {
          const q = Number(item.quantity || 0);
          empBreakdown[empName].totalQty += q;
          empBreakdown[empName].items[item.name] = (empBreakdown[empName].items[item.name] || 0) + q;
        });
      }
    });

    const departmentsSummary = Object.entries(deptBreakdown)
      .map(([name, data]) => ({ name, totalSales: data.totalSales, totalQty: data.totalQty }))
      .sort((a, b) => b.totalSales - a.totalSales);

    const employeesSummary = Object.entries(empBreakdown)
      .map(([name, data]) => ({
        name,
        totalSales: data.totalSales,
        totalTurns: data.totalTurns,
        totalQty: data.totalQty,
        items: Object.entries(data.items).map(([itemName, qty]) => ({ name: itemName, qty })).sort((a, b) => b.qty - a.qty)
      }))
      .sort((a, b) => b.totalTurns - a.totalTurns);

    return {
      startIso,
      endIso,
      cashier: cashierName,
      label,
      initialCash: baseCashAmount,
      transactions,
      summary,
      departmentsSummary,
      employeesSummary,
      validSalesCount: validSalesInRange.length,
      profitMetrics: {
        grossSales: shiftGrossSales,
        collectedSales: shiftCollectedSales,
        totalCost: shiftTotalCost,
        discounts: shiftDiscounts,
        netProfit: shiftNetProfit
      }
    };
  };

  const activeCorteReport = useMemo(() => {
    return computeCorteReportData(
      activeCorteRange.startIso,
      activeCorteRange.endIso,
      activeCorteRange.cashier,
      activeCorteRange.label,
      activeCorteRange.baseCash
    );
  }, [activeCorteRange, salesHistory, financingsList, customersList, cashOutsList, productsList]);

  const dailyTransactions = activeCorteReport.transactions;
  const dailySummary = activeCorteReport.summary;
  const departmentSalesSummary = activeCorteReport.departmentsSummary;
  const employeeTurnosSummary = activeCorteReport.employeesSummary;

  const countedCash = useMemo(() => {
    return Object.entries(cashDenominations).reduce((acc: number, [den, count]) => {
      const val = Number(den);
      const qty = Number(count);
      return acc + (val * qty);
    }, 0);
  }, [cashDenominations]);

  const profitStats = useMemo(() => {
    const now = new Date();
    const isInPeriod = (dateStr: string, days: number) => {
      const date = new Date(dateStr);
      const diff = now.getTime() - date.getTime();
      return !isNaN(date.getTime()) && diff >= 0 && diff <= days * 24 * 60 * 60 * 1000;
    };

    const stats = {
      diario: activeCorteReport.profitMetrics.netProfit,
      semanal: 0,
      quincenal: 0,
      mensual: 0,
      anual: 0
    };

    salesHistory.forEach((sale: any) => {
      if (!sale || sale.status === 'cancelada' || sale.status === 'devuelta') return;
      const { netProfit } = calculateSaleProfitBreakdown(sale);
      const saleDate = new Date(sale.date);
      if (isNaN(saleDate.getTime())) return;

      if (isInPeriod(sale.date, 7)) stats.semanal += netProfit;
      if (isInPeriod(sale.date, 15)) stats.quincenal += netProfit;

      if (saleDate.getMonth() === now.getMonth() && saleDate.getFullYear() === now.getFullYear()) {
        stats.mensual += netProfit;
      }

      if (saleDate.getFullYear() === now.getFullYear()) {
        stats.anual += netProfit;
      }
    });

    return stats;
  }, [salesHistory, productsList, activeCorteReport]);

  useEffect(() => {
    const defaultsToRemove = ['Granos', 'Aceites', 'Lácteos', 'Bebidas'];
    setDepartments(prev => prev.filter(d => !defaultsToRemove.includes(d)));
  }, []);

  // Restore from IndexedDB overflow if localStorage was full on previous session
  useEffect(() => {
    const hasOverflow = localStorage.getItem('yg_products_overflow') === '1';
    if (hasOverflow || productsList.length === 0) {
      loadProductsOverflowDB().then((overflow) => {
        if (overflow && overflow.length > 0 && overflow.length >= productsList.length) {
          setProductsList(prev => (prev.length === 0 || hasOverflow ? deduplicateProducts(overflow) : prev));
        }
      });
    }
  }, []);

  // Sync to LocalStorage (with IndexedDB overflow fallback so products never vanish on 5MB quota)
  useEffect(() => {
    const serialized = JSON.stringify(productsList);
    saveProductsOverflowDB(serialized);
    try {
      localStorage.setItem('yg_products', serialized);
      localStorage.removeItem('yg_products_overflow');
    } catch (err) {
      console.warn('LocalStorage quota reached for products; using IndexedDB backup.', err);
      try {
        localStorage.setItem('yg_products_overflow', '1');
      } catch {}
    }
  }, [productsList]);

  useEffect(() => {
    localStorage.setItem('yg_departments', JSON.stringify(departments));
  }, [departments]);

  useEffect(() => {
    localStorage.setItem('yg_sales', JSON.stringify(salesHistory));
  }, [salesHistory]);

  useEffect(() => {
    localStorage.setItem('yg_promotions', JSON.stringify(promotionsList));
  }, [promotionsList]);

  useEffect(() => {
    localStorage.setItem('yg_customers', JSON.stringify(customersList));
  }, [customersList]);

  useEffect(() => {
    localStorage.setItem('yg_financings', JSON.stringify(financingsList));
  }, [financingsList]);

  useEffect(() => {
    localStorage.setItem('yg_cash_outs', JSON.stringify(cashOutsList));
  }, [cashOutsList]);

  // Guardado automático periódico
  useEffect(() => {
    if (!backupConfig.autoBackup) return;
    const interval = setInterval(() => {
      handleAutoBackup();
    }, backupConfig.backupInterval * 60 * 1000);
    return () => clearInterval(interval);
  }, [productsList, salesHistory, customersList, financingsList, cashOutsList, departments, promotionsList, cashDenominations, usersList, backupConfig]);

  // Actualización automática de estados de financiamiento
  useEffect(() => {
    const today = new Date();
    let hasChanged = false;
    
    const updated = financingsList.map(f => {
      if (f.remainingAmount <= 0) {
        if (f.status !== 'completado') {
          hasChanged = true;
          return { ...f, status: 'completado' as const };
        }
        return f;
      }
      
      const lastPaymentDate = f.payments.length > 0 
        ? f.payments[f.payments.length - 1].date
        : f.startDate;
      
      const lastDate = new Date(lastPaymentDate);
      const daysToAdd = f.installmentsFrequency === 'semanal' ? 7 
        : f.installmentsFrequency === 'quincenal' ? 15 
        : 30;
        
      const nextDate = new Date(lastDate);
      nextDate.setDate(nextDate.getDate() + daysToAdd);
      
      const overdueDate = new Date(nextDate);
      overdueDate.setDate(overdueDate.getDate() + 2);
      
      if (today > overdueDate && f.status !== 'atrasado') {
        hasChanged = true;
        return { ...f, status: 'atrasado' as const };
      } else if (today <= overdueDate && f.status === 'atrasado') {
        hasChanged = true;
        return { ...f, status: 'activo' as const };
      }
      return f;
    });

    if (hasChanged) {
      setFinancingsList(updated);
    }
  }, []);

  // Product View States
  const [productMode, setProductMode] = useState<'nuevo' | 'modificar' | 'departamentos'>('nuevo');
  const [isSearchingToModify, setIsSearchingToModify] = useState(false);
  const [isSearchingToDelete, setIsSearchingToDelete] = useState(false);
  const [modifySearchTerm, setModifySearchTerm] = useState('');
  const [newDeptName, setNewDeptName] = useState('');

  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  // Auto-focus logic
  useEffect(() => {
    if (currentView === 'ventas') {
      ventasSearchRef.current?.focus();
    } else if (currentView === 'productos') {
      if (isSearchingToModify) {
        modifySearchRef.current?.focus();
      } else {
        barcodeInputRef.current?.focus();
      }
    }
  }, [currentView, isSearchingToModify]);

  const [editingSale, setEditingSale] = useState<any | null>(null);
  const [saleEditForm, setSaleEditForm] = useState({
    paymentMethod: '',
    notes: ''
  });

  // Sales by Period States
  const [salesStartDate, setSalesStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [salesEndDate, setSalesEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedProductFilterId, setSelectedProductFilterId] = useState<string>('');

  // Salidas de Dinero States
  const [cashOutForm, setCashOutForm] = useState({
    amount: '',
    description: '',
    category: 'Otros'
  });

  const [transferForm, setTransferForm] = useState({
    reference: '',
    bank: ''
  });

  const BANKS = ['Banco Popular', 'Banreservas', 'BHD León', 'Scotiabank', 'Progreso', 'Otros'];

  // Promotion States
  const [promoForm, setPromoForm] = useState({
    title: '',
    description: '',
    price: '' as string | number,
    costPrice: '' as string | number,
    productIds: [] as Array<number | string>,
    image: null as string | null,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    active: true
  });
  const [promoProductSearch, setPromoProductSearch] = useState('');
  const [editingPromoId, setEditingPromoId] = useState<number | null>(null);

  const [customerForm, setCustomerForm] = useState({
    name: '',
    phone: '',
    email: '',
    rnc: '',
    discountPercentage: 0,
    address: ''
  });
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedFinancingId, setSelectedFinancingId] = useState<number | null>(null);
  const [financingStatusFilter, setFinancingStatusFilter] = useState<'todos' | 'activo' | 'atrasado' | 'completado'>('todos');
  const [stockAdjustment, setStockAdjustment] = useState<string>('');
  const [viewingHistoryId, setViewingHistoryId] = useState<number | null>(null);
  const [financingCustomerFilter, setFinancingCustomerFilter] = useState<number | null>(null);
  const [financingViewMode, setFinancingViewMode] = useState<'folders' | 'contracts'>('folders');
  const [selectedFolderKey, setSelectedFolderKey] = useState<string | null>(null);
  const [selectedDebtIds, setSelectedDebtIds] = useState<Array<string | number>>([]);
  const [groupedAbonoAmount, setGroupedAbonoAmount] = useState<string>('');
  const [groupedAbonoNote, setGroupedAbonoNote] = useState<string>('');
  const [singleAbonoAmount, setSingleAbonoAmount] = useState<string>('');
  const [singleAbonoNote, setSingleAbonoNote] = useState<string>('');
  const [lastFinancingReceipt, setLastFinancingReceipt] = useState<FinancingReceiptData | null>(null);
  const [showCommonProductDialog, setShowCommonProductDialog] = useState(false);
  const [showQuickChargeDialog, setShowQuickChargeDialog] = useState(false);
  const [quickChargeForm, setQuickChargeForm] = useState({
    amount: '',
    concept: 'Cobro Directo / Monto Libre',
    paymentMethod: 'efectivo' as 'efectivo' | 'tarjeta' | 'transferencia' | 'dolares',
    receivedAmount: '',
    reference: '',
    bank: 'Banco Popular',
    printTicket: true
  });
  const [showNoteDialog, setShowNoteDialog] = useState(false);
  const [showPreCuentaNoteDialog, setShowPreCuentaNoteDialog] = useState(false);
  const [preCuentaNote, setPreCuentaNote] = useState('');
  const [preCuentaAccountToPrint, setPreCuentaAccountToPrint] = useState<OpenAccount | null>(null);
  const [preCuentaPrinterSize, setPreCuentaPrinterSize] = useState<'80mm' | '58mm' | 'office'>('80mm');
  const [showTurnEmployeeDialog, setShowTurnEmployeeDialog] = useState(false);
  const [isProcessingTurn, setIsProcessingTurn] = useState(false);
  const [selectedTurnEmployeeId, setSelectedTurnEmployeeId] = useState<number | null>(null);
  const [manualTurnEmployeeName, setManualTurnEmployeeName] = useState('');
  const [turnEmployeeSearch, setTurnEmployeeSearch] = useState('');
  const [turnEmployeeAreaFilter, setTurnEmployeeAreaFilter] = useState('Todos');
  const [currentSaleEmployeeName, setCurrentSaleEmployeeName] = useState<string | null>(null);

  // Refs for Barcode Scanner Support
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const descriptionInputRef = useRef<HTMLInputElement>(null);
  const ventasSearchRef = useRef<HTMLInputElement>(null);
  const modifySearchRef = useRef<HTMLInputElement>(null);

  // Barcode Scanner Integration (Compatible with any scanner)
  const barcodeBufferRef = useRef<string>('');
  const lastBarcodeKeyTimeRef = useRef<number>(0);
  const lastAddedByScanRef = useRef<{ id: string; time: number } | null>(null);
  const isSavingProductRef = useRef<boolean>(false);

  const triggerSingleScanAdd = (product: any, toastText?: string) => {
    if (!product) return;
    const prodId = String(product.id);
    const now = Date.now();
    if (
      lastAddedByScanRef.current &&
      lastAddedByScanRef.current.id === prodId &&
      now - lastAddedByScanRef.current.time < 450
    ) {
      return;
    }
    lastAddedByScanRef.current = { id: prodId, time: now };
    barcodeBufferRef.current = '';
    addToCart(product);
    if (toastText) {
      showMessage(toastText, 'success');
    }
  };

  useEffect(() => {
    const handleScannerInput = (e: KeyboardEvent) => {
      // Shortcut F4: Open Quick Charge Dialog
      if (e.key === 'F4') {
        e.preventDefault();
        setQuickChargeForm({
          amount: '',
          concept: 'Cobro Directo / Monto Libre',
          paymentMethod: 'efectivo',
          receivedAmount: '',
          reference: '',
          bank: 'Banco Popular',
          printTicket: true
        });
        setShowQuickChargeDialog(true);
        return;
      }

      // Only active in 'ventas' view and when not in checkout or other blocking dialogs
      if (currentView !== 'ventas' || isCheckoutOpen || showNoteDialog || showCommonProductDialog || showQuickChargeDialog) {
        return;
      }

      // If focus is in another input (like customer search or name fields), don't intercept typing
      if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) {
        if (document.activeElement !== ventasSearchRef.current) {
           return;
        }
      }

      const currentTime = Date.now();
      const diff = currentTime - lastBarcodeKeyTimeRef.current;
      lastBarcodeKeyTimeRef.current = currentTime;

      // Typical scanner speed is < 50ms between characters. 
      // If it's slower than 100ms, it's likely manual typing.
      if (diff > 100) {
        barcodeBufferRef.current = '';
      }

      if (e.key === 'Enter') {
        const code = barcodeBufferRef.current.trim();
        if (code.length >= 3) {
          const product = productsList.find(p => (p.barcode || '').toString().trim() === code || String(p.id) === code);
          if (product) {
            e.preventDefault();
            e.stopPropagation();
            triggerSingleScanAdd(product, `Escaneado: ${product.name}`);
            setSearchTerm('');
            return;
          }
        }
        // If Enter is pressed but we didn't add anything (maybe scanner suffix), clear buffer
        barcodeBufferRef.current = '';
      } else if (e.key.length === 1) {
        barcodeBufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleScannerInput, true); // Use capture phase to be first
    return () => window.removeEventListener('keydown', handleScannerInput, true);
  }, [currentView, isCheckoutOpen, showNoteDialog, showCommonProductDialog, showQuickChargeDialog, productsList]);
  const [saleNote, setSaleNote] = useState('');
  const [commonProductForm, setCommonProductForm] = useState({
    name: '',
    price: '',
    cost: ''
  });
  const [cardForm, setCardForm] = useState({
    reference: ''
  });

  // Financing Form state in Checkout
  const [financingForm, setFinancingForm] = useState({
    downPayment: 0,
    installments: 4,
    frequency: 'semanal' as const,
    installmentAmount: 0
  });

  // Product Form State
  const [productForm, setProductForm] = useState({
    barcode: '',
    description: '',
    sellType: 'unit',
    costPrice: 0,
    sellPrice: 0,
    wholesalePrice: 0,
    department: 'Sin Departamento',
    useInventory: true,
    currentStock: 0,
    minStock: 0,
    image: null as string | null
  });

  const optimizeImage = (file: File, callback: (dataUrl: string) => void, maxSize = 420) => {
    if (file.size > 2 * 1024 * 1024) {
      showMessage('La imagen es demasiado grande. Máximo 2MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxSize) {
            height *= maxSize / width;
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width *= maxSize / height;
            height = maxSize;
          }
        }

        canvas.width = Math.max(1, Math.round(width));
        canvas.height = Math.max(1, Math.round(height));
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL('image/jpeg', 0.68));
      };
      img.onerror = () => showMessage('Error al procesar la imagen', 'error');
      img.src = event.target?.result as string;
    };
    reader.onerror = () => showMessage('Error al leer el archivo', 'error');
    reader.readAsDataURL(file);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      optimizeImage(file, (dataUrl) => {
        setProductForm(prev => ({ ...prev, image: dataUrl }));
        showMessage('Imagen optimizada y cargada', 'success');
      }, 420);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      optimizeImage(file, (dataUrl) => {
        setTicketConfig(prev => ({ ...prev, logo: dataUrl }));
        showMessage('Logo de factura actualizado correctamente', 'success');
      }, 800);
    }
  };

  const [editingProductId, setEditingProductId] = useState<string | number | null>(null);

  const findProduct = (term: string) => {
    const trimmed = term.trim();
    const lowerTerm = trimmed.toLowerCase();
    return productsList.find(p => 
      String(p.id) === trimmed || 
      (p.barcode && String(p.barcode).trim() === trimmed) ||
      (p.name && p.name.toLowerCase().trim() === lowerTerm) ||
      (p.description && p.description.toLowerCase().trim() === lowerTerm)
    );
  };

  const loadProductData = (product: any) => {
    setProductForm({
      barcode: product.barcode || product.id.toString(),
      description: product.description || product.name,
      sellType: product.sellType || 'unit',
      costPrice: product.costPrice || (product.price * 0.7),
      sellPrice: product.sellPrice || product.price,
      wholesalePrice: product.wholesalePrice || (product.price * 0.9),
      department: product.department || product.category,
      useInventory: product.useInventory !== undefined ? product.useInventory : true,
      currentStock: product.currentStock !== undefined ? product.currentStock : product.stock,
      minStock: product.minStock || 5,
      image: product.image || null
    });
    setEditingProductId(product.id);
    setProductMode('modificar');
    setIsSearchingToModify(false);
    setIsSearchingToDelete(false);
    setModifySearchTerm('');
  };

  const loadProductToModify = () => {
    const product = findProduct(modifySearchTerm);
    if (product) {
      loadProductData(product);
    } else {
      showMessage('Producto no encontrado', 'error');
    }
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);

        if (data.length === 0) {
          setImportStatus({ type: 'error', message: 'El archivo está vacío' });
          return;
        }

        const existingByBarcode = new Map<string, any>();
        productsList.forEach(p => {
          const bc = (p.barcode || '').toString().trim().toLowerCase();
          if (bc) existingByBarcode.set(bc, p);
        });

        const baseTimestamp = Date.now() * 1000;
        const importedProducts: any[] = [];
        const seenBarcodesInFile = new Set<string>();
        const newDepts = new Set(departments);

        data.forEach((row: any, idx: number) => {
          const barcode = (row.Codigo?.toString() || row.barcode?.toString() || '').trim();
          const description = (row.Descripcion?.toString() || row.description?.toString() || row.Nombre?.toString() || '').trim();
          if (!barcode || !description) return;

          const barcodeKey = barcode.toLowerCase();
          if (seenBarcodesInFile.has(barcodeKey)) return;
          seenBarcodesInFile.add(barcodeKey);

          const sellType = (row.Tipo || row.sellType)?.toString().toLowerCase() === 'pesado' ? 'weight' : 'unit';
          const costPrice = parseFloat(row.Costo || row.costPrice) || 0;
          const sellPrice = parseFloat(row.Precio || row.sellPrice || row.price) || 0;
          const wholesalePrice = parseFloat(row.Mayoreo || row.wholesalePrice) || sellPrice;
          const department = ((row.Departamento || row.department || row.category)?.toString() || 'Sin Departamento').trim() || 'Sin Departamento';
          const currentStock = parseFloat(row.Existencia || row.currentStock || row.stock) || 0;
          const minStock = parseFloat(row.Minimo || row.minStock) || 5;

          newDepts.add(department);

          const existingMatch = existingByBarcode.get(barcodeKey);
          importedProducts.push({
            id: existingMatch ? existingMatch.id : (baseTimestamp + idx),
            name: description,
            barcode,
            description,
            sellType,
            costPrice,
            sellPrice,
            wholesalePrice,
            department,
            category: department,
            price: sellPrice,
            useInventory: true,
            currentStock,
            stock: currentStock,
            minStock,
            image: existingMatch?.image || null
          });
        });

        if (importedProducts.length > 0) {
          setProductsList(prev => deduplicateProducts([...prev, ...importedProducts]));
          cloudSync.syncProductsBatch(importedProducts);
          setDepartments(Array.from(newDepts));
          setImportStatus({ type: 'success', message: `Se importaron ${importedProducts.length} productos exitosamente` });
        } else {
          setImportStatus({ type: 'error', message: 'No se encontraron productos válidos en el archivo' });
        }
      } catch (err) {
        setImportStatus({ type: 'error', message: 'Error al procesar el archivo Excel' });
      }
    };
    reader.readAsBinaryString(file);
  };

  const getProductDepartment = (p: any): string => {
    if (!p) return 'Sin Departamento';
    return (p.department || p.category || 'Sin Departamento').toString().trim() || 'Sin Departamento';
  };

  const getPromoStatus = (promo: Promotion): 'activa' | 'programada' | 'vencida' | 'pausada' => {
    if (!promo.active) return 'pausada';
    const today = new Date().toISOString().split('T')[0];
    if (promo.startDate && promo.startDate > today) return 'programada';
    if (promo.endDate && promo.endDate < today) return 'vencida';
    return 'activa';
  };

  const promoToPosItem = (promo: Promotion) => {
    const linkedIds = Array.isArray(promo.productIds) ? promo.productIds : [];
    const linkedProducts = linkedIds
      .map(id => productsList.find(p => String(p.id) === String(id)))
      .filter(Boolean);
    const regularPrice = linkedProducts.reduce((sum, p: any) => sum + Number(p.sellPrice ?? p.price ?? 0), 0);
    const computedCost = linkedProducts.reduce((sum, p: any) => sum + Number(p.costPrice ?? 0), 0);
    const promoPrice = Number(promo.price !== undefined ? promo.price : (regularPrice || 0));
    const promoCost = Number(promo.costPrice !== undefined && promo.costPrice !== null ? promo.costPrice : computedCost);
    return {
      id: `promo-${promo.id}`,
      promoId: promo.id,
      isPromo: true,
      name: `PROMO: ${promo.title}`,
      description: promo.description || promo.title,
      title: promo.title,
      price: promoPrice,
      sellPrice: promoPrice,
      costPrice: promoCost,
      regularPrice,
      image: promo.image || (linkedProducts[0]?.image ?? null),
      department: 'Promociones',
      category: 'Promociones',
      stock: 999,
      minStock: 0,
      useInventory: false,
      barcode: `PROMO-${promo.id.toString().slice(-4)}`,
      startDate: promo.startDate,
      endDate: promo.endDate,
      promoProducts: linkedProducts.map((p: any) => ({
        id: p.id,
        name: p.name || p.description || 'Producto',
        quantity: 1
      }))
    };
  };

  const activePromotionsForSale = useMemo(() => {
    return promotionsList
      .filter(p => getPromoStatus(p) === 'activa')
      .map(p => promoToPosItem(p));
  }, [promotionsList, productsList]);

  const availableDepartments = useMemo(() => {
    const deptSet = new Set<string>();
    if (activePromotionsForSale.length > 0) {
      deptSet.add('Promociones');
    }
    departments.forEach(d => {
      if (d && d.trim()) deptSet.add(d.trim());
    });
    productsList.forEach(p => {
      const d = getProductDepartment(p);
      if (d) deptSet.add(d);
    });
    if (deptSet.size === 0) deptSet.add('Sin Departamento');
    return ['Todos', ...Array.from(deptSet)];
  }, [departments, productsList, activePromotionsForSale]);

  const filteredProducts = useMemo(() => {
    const lowerTerm = searchTerm.toLowerCase().trim();
    const rawTerm = searchTerm.trim();
    if (selectedDeptFilter === 'Promociones') {
      if (!lowerTerm) return activePromotionsForSale;
      return activePromotionsForSale.filter(p =>
        p.title.toLowerCase().includes(lowerTerm) ||
        p.name.toLowerCase().includes(lowerTerm) ||
        (p.description && p.description.toLowerCase().includes(lowerTerm)) ||
        (p.barcode && p.barcode.toLowerCase().includes(lowerTerm))
      );
    }

    let list: any[] = productsList;
    if (lowerTerm) {
      list = list.filter(p => 
        (p.name && p.name.toLowerCase().includes(lowerTerm)) ||
        (p.description && p.description.toLowerCase().includes(lowerTerm)) ||
        (p.category && p.category.toLowerCase().includes(lowerTerm)) ||
        (p.department && p.department.toLowerCase().includes(lowerTerm)) ||
        (p.barcode && p.barcode.toString().includes(rawTerm)) ||
        (p.id && p.id.toString().includes(rawTerm))
      );
      if (selectedDeptFilter === 'Todos') {
        const matchingPromos = activePromotionsForSale.filter(p =>
          p.title.toLowerCase().includes(lowerTerm) ||
          p.name.toLowerCase().includes(lowerTerm) ||
          (p.description && p.description.toLowerCase().includes(lowerTerm)) ||
          (p.barcode && p.barcode.toLowerCase().includes(lowerTerm))
        );
        list = [...matchingPromos, ...list];
      }
    }
    if (selectedDeptFilter !== 'Todos') {
      list = list.filter(p => getProductDepartment(p).toLowerCase() === selectedDeptFilter.toLowerCase().trim());
    }
    return list;
  }, [searchTerm, productsList, selectedDeptFilter, activePromotionsForSale]);

  const filteredSalesHistory = useMemo(() => {
    return salesHistory.filter(sale => {
      const saleDate = sale.date.split('T')[0];
      const matchesDate = !salesDateFilter || saleDate === salesDateFilter;
      const customer = customersList.find(c => c.id === sale.customerId);
      const matchesSearch = !salesSearchTerm || 
        sale.id.toString().includes(salesSearchTerm) ||
        sale.cashier.toLowerCase().includes(salesSearchTerm.toLowerCase()) ||
        (customer && customer.name.toLowerCase().includes(salesSearchTerm.toLowerCase()));
      
      return matchesDate && matchesSearch;
    });
  }, [salesHistory, salesSearchTerm, salesDateFilter, customersList]);

  const lowStockProducts = useMemo(() => {
    return productsList.filter(p => 
      p.useInventory && 
      (p.currentStock !== undefined ? p.currentStock : p.stock) <= (p.minStock || 0)
    );
  }, [productsList]);

  const inventoryValue = useMemo(() => {
    return productsList.reduce((acc, p) => acc + ((p.costPrice || (p.price * 0.7)) * (p.currentStock || p.stock || 0)), 0);
  }, [productsList]);

  const quickProducts = useMemo(() => {
    let list = productsList;
    if (selectedDeptFilter !== 'Todos') {
      list = list.filter(p => getProductDepartment(p).toLowerCase() === selectedDeptFilter.toLowerCase().trim());
    }
    return list;
  }, [productsList, selectedDeptFilter]);

  const ensureCartItemIds = (items: CartItem[]): CartItem[] => {
    return items.map((item, idx) => ({
      ...item,
      cartItemId: item.cartItemId || `${item.id}-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 9)}`
    }));
  };

  const addToCart = (product: any) => {
    if (product.sellType === 'weight') {
      setProductPendingWeight(product);
      return;
    }

    if (product.isPromo && Number(product.price || 0) <= 0) {
      showMessage('Asigna un precio a esta promoción en Productos → Promociones para facturarla.', 'error');
      return;
    }

    setCart(prev => {
      const newCartItemId = `${product.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      return [...prev, { 
        id: product.id, 
        cartItemId: newCartItemId,
        name: product.isPromo ? product.name : (product.description || product.name), 
        price: Number(product.sellPrice ?? product.price ?? 0), 
        costPrice: Number(product.costPrice || 0),
        quantity: 1,
        ...(product.isPromo ? {
          isPromo: true,
          promoId: product.promoId,
          promoProducts: Array.isArray(product.promoProducts) ? product.promoProducts : []
        } : {})
      }];
    });
  };

  const removeFromCart = (cartItemId: string | number) => {
    setCart(prev => prev.filter(item => (item.cartItemId || item.id) !== cartItemId));
  };

  const updateCartItemPrice = (cartItemId: string | number, newPrice: number) => {
    setCart(prev => prev.map(item => 
      (item.cartItemId || item.id) === cartItemId ? { ...item, price: newPrice } : item
    ));
    setEditingPriceId(null);
  };

  const updateCartItemQuantity = (cartItemId: string | number, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(cartItemId);
    } else {
      setCart(prev => prev.map(item => 
        (item.cartItemId || item.id) === cartItemId ? { ...item, quantity: newQuantity } : item
      ));
    }
    setEditingQuantityId(null);
  };

  const subtotal = cart.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 0)), 0);
  
  const selectedCustomerData = useMemo(() => {
    return customersList.find(c => c.id === selectedCustomerId);
  }, [selectedCustomerId, customersList]);

  const customerDiscountAmount = useMemo(() => {
    if (!selectedCustomerData || !selectedCustomerData.discountPercentage) return 0;
    return (subtotal * selectedCustomerData.discountPercentage) / 100;
  }, [subtotal, selectedCustomerData]);

  const subtotalAfterDiscount = (subtotal || 0) - (customerDiscountAmount || 0);
  const itbisAmount = useItbis ? (subtotalAfterDiscount * (taxRate / 100)) : 0;
  const tipAmount = ((subtotalAfterDiscount || 0) * (tipPercentage || 0)) / 100;
  const total = (subtotalAfterDiscount || 0) + itbisAmount + (tipAmount || 0);
  const totalItems = cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  const handleHoldCart = () => {
    if (cart.length === 0) {
      showMessage('El carrito está vacío', 'error');
      return;
    }
    setShowHoldDialog(true);
    setHoldAccountName('');
  };

  const confirmHoldCart = () => {
    if (!holdAccountName.trim()) {
      showMessage('Ingrese un nombre para la cuenta', 'error');
      return;
    }

    const newAccount: OpenAccount = {
      id: Date.now(),
      name: holdAccountName.trim(),
      items: [...cart],
      total: total,
      createdAt: new Date().toISOString(),
      customerId: selectedCustomerId
    };

    setOpenAccounts(prev => [...prev, newAccount]);
    setCart([]);
    setSelectedCustomerId(null);
    setShowHoldDialog(false);
    setHoldAccountName('');
    showMessage(`Cuenta "${newAccount.name}" guardada en espera`, 'success');
  };

  const handleCreateQuotation = () => {
    if (cart.length === 0) {
      showMessage('El carrito está vacío', 'error');
      return;
    }
    
    // Valid for 15 days
    const validUntilDate = new Date();
    validUntilDate.setDate(validUntilDate.getDate() + 15);

    const newQuotation: Quotation = {
      id: Date.now(),
      items: [...cart],
      subtotal: subtotalAfterDiscount,
      discount: customerDiscountAmount,
      itbis: itbisAmount,
      taxName,
      taxRate,
      total: total,
      createdAt: new Date().toISOString(),
      validUntil: validUntilDate.toISOString(),
      customerId: selectedCustomerId,
      customerName: selectedCustomerData?.name || 'Cliente Genérico',
      status: 'pendiente'
    };

    setQuotationsList(prev => [newQuotation, ...prev]);
    showMessage('Cotización generada correctamente', 'success');
  };

  const handleShareQuotationWhatsApp = (quot: Quotation) => {
    const text = `*COTIZACIÓN - ${ticketConfig.storeName}*%0A` +
      `--------------------------------%0A` +
      `*ID:* #${quot.id.toString().slice(-8)}%0A` +
      `*Cliente:* ${quot.customerName}%0A` +
      `*Fecha:* ${new Date(quot.createdAt).toLocaleDateString()}%0A` +
      `*Vence:* ${new Date(quot.validUntil).toLocaleDateString()}%0A` +
      `--------------------------------%0A` +
      `*TOTAL RD$: ${quot.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}*%0A` +
      `--------------------------------%0A` +
      `_Precios sujetos a cambios._%0A` +
      `¡Gracias por preferirnos!`;
    
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const deleteQuotation = (id: number) => {
    setQuotationsList(prev => prev.filter(q => q.id !== id));
    showMessage('Cotización eliminada', 'info');
  };

  const escapeHtml = (value: any): string => {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  const formatPrintDateTime = (rawDate: any): string => {
    try {
      const d = rawDate ? new Date(rawDate) : new Date();
      return !isNaN(d.getTime()) ? d.toLocaleString() : new Date().toLocaleString();
    } catch {
      return new Date().toLocaleString();
    }
  };

  const formatPrintDate = (rawDate: any): string => {
    try {
      const d = rawDate ? new Date(rawDate) : new Date();
      return !isNaN(d.getTime()) ? d.toLocaleDateString() : new Date().toLocaleDateString();
    } catch {
      return new Date().toLocaleDateString();
    }
  };

  const getPrintLayoutMetrics = (selectedSize?: string) => {
    const size = selectedSize || ticketConfig?.printSize || '80mm';
    const isOffice = size === 'office';
    const is58 = size === '58mm';
    const maxWidth = isOffice ? '190mm' : (is58 ? '54mm' : '76mm');
    const padding = isOffice ? '0' : (is58 ? '1.5mm 2mm' : '2mm 3mm');
    const pageRule = isOffice
      ? '@page { size: auto; margin: 10mm; }'
      : `@page { size: ${is58 ? '58mm' : '80mm'} auto; margin: 0; }`;

    let fontMultiplier = 1;
    if (ticketConfig?.fontSize === 'sm') fontMultiplier = 0.85;
    if (ticketConfig?.fontSize === 'lg') fontMultiplier = 1.2;

    const baseFontSize = is58 ? 10 : (isOffice ? 13 : 11.5);
    const fontSize = `${Math.round(baseFontSize * fontMultiplier)}px`;
    const storeNameSize = `${Math.round((isOffice ? 26 : (is58 ? 15 : 18)) * fontMultiplier)}px`;
    const subFontSize = `${Math.round((isOffice ? 11.5 : (is58 ? 9.5 : 10.5)) * fontMultiplier)}px`;
    const totalsSize = `${Math.round((isOffice ? 16 : (is58 ? 12 : 13.5)) * fontMultiplier)}px`;
    const fontFamily = ticketConfig?.fontFamily || (isOffice ? "'Inter', 'Segoe UI', Arial, sans-serif" : "'Courier New', Courier, monospace");
    const fontWeight = ticketConfig?.isBold ? 'bold' : 'normal';

    return {
      size,
      isOffice,
      is58,
      maxWidth,
      padding,
      pageRule,
      fontSize,
      storeNameSize,
      subFontSize,
      totalsSize,
      fontFamily,
      fontWeight,
    };
  };

  const printHTML = (html: string) => {
    try {
      const existingFrame = document.getElementById('print-iframe');
      if (existingFrame) {
        existingFrame.remove();
      }

      const printFrame = document.createElement('iframe');
      printFrame.id = 'print-iframe';
      printFrame.setAttribute('aria-hidden', 'true');
      printFrame.style.position = 'fixed';
      printFrame.style.left = '-10000px';
      printFrame.style.top = '0';
      printFrame.style.width = '210mm';
      printFrame.style.height = '297mm';
      printFrame.style.opacity = '0';
      printFrame.style.pointerEvents = 'none';
      printFrame.style.border = 'none';
      document.body.appendChild(printFrame);

      const doc = printFrame.contentWindow?.document || printFrame.contentDocument;
      const win = printFrame.contentWindow;
      if (!doc || !win) {
        throw new Error('No se pudo inicializar el documento de impresión');
      }

      const normalizedHtml = /^\s*<!doctype/i.test(html) ? html : `<!DOCTYPE html>${html}`;
      doc.open();
      doc.write(normalizedHtml);
      doc.close();

      let printed = false;
      const cleanup = () => {
        setTimeout(() => {
          if (printFrame.isConnected) {
            printFrame.remove();
          }
        }, 1000);
      };

      const triggerPrint = () => {
        if (printed || !printFrame.isConnected) return;
        printed = true;
        try {
          win.addEventListener('afterprint', cleanup, { once: true });
          win.focus();
          win.print();
          setTimeout(() => {
            if (printFrame.isConnected) {
              printFrame.remove();
            }
          }, 60000);
        } catch (e) {
          console.error("Iframe print error:", e);
          if (printFrame.isConnected) {
            printFrame.remove();
          }
          showMessage('No se pudo abrir la ventana de impresión', 'error');
        }
      };

      const waitForImages = (): Promise<void> => {
        const imgs = Array.from(doc.images || []);
        if (imgs.length === 0) return Promise.resolve();

        return Promise.race([
          Promise.all(
            imgs.map(
              (img) =>
                new Promise<void>((resolve) => {
                  const finish = () => {
                    if (typeof img.decode === 'function') {
                      img.decode().catch(() => {}).finally(resolve);
                    } else {
                      resolve();
                    }
                  };
                  if (img.complete) {
                    finish();
                  } else {
                    img.addEventListener('load', finish, { once: true });
                    img.addEventListener('error', () => resolve(), { once: true });
                  }
                })
            )
          ).then(() => undefined),
          new Promise<void>((resolve) => setTimeout(resolve, 1500)),
        ]);
      };

      const waitForFonts = (): Promise<void> => {
        if (!doc.fonts || !doc.fonts.ready) return Promise.resolve();
        return Promise.race([
          doc.fonts.ready.then(() => undefined).catch(() => undefined),
          new Promise<void>((resolve) => setTimeout(resolve, 350)),
        ]);
      };

      // Safety fallback in case document promise chains stall
      const safetyTimer = setTimeout(triggerPrint, 2000);

      Promise.all([waitForImages(), waitForFonts()]).finally(() => {
        clearTimeout(safetyTimer);
        requestAnimationFrame(() => {
          requestAnimationFrame(triggerPrint);
        });
      });
    } catch (err) {
      console.error("Print utility error:", err);
      showMessage('Error al preparar el documento para imprimir', 'error');
    }
  };

  const handlePrintQuotation = (quot: Quotation) => {
    const m = getPrintLayoutMetrics();
    const quotItems = Array.isArray(quot.items) ? quot.items : [];
    const quotTotal = Number(quot.total || 0);
    const quotItbis = Number(quot.itbis || 0);
    const quotTaxName = quot.taxName || taxName;
    const quotTaxRate = Number.isFinite(Number(quot.taxRate)) ? Number(quot.taxRate) : taxRate;
    const quotSubtotal = Number(quot.subtotal) > 0 ? Number(quot.subtotal) : (quotItbis > 0 ? Math.max(0, quotTotal - quotItbis) : quotTotal);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Cotización - ${escapeHtml(quot.customerName)}</title>
          <style>
            *, *::before, *::after { box-sizing: border-box; }
            html, body {
              margin: 0 auto;
              padding: 0;
              background: #fff;
              color: #000;
            }
            body {
              font-family: ${m.fontFamily};
              font-weight: ${m.fontWeight};
              width: 100%;
              max-width: ${m.maxWidth};
              padding: ${m.padding};
              line-height: 1.35;
              font-size: ${m.fontSize};
              overflow-wrap: anywhere;
            }
            .header { text-align: center; margin-bottom: ${m.isOffice ? '16px' : '10px'}; border-bottom: 2px solid #000; padding-bottom: 8px; }
            .logo { max-width: ${m.isOffice ? '55mm' : (m.is58 ? '32mm' : '40mm')}; max-height: ${m.isOffice ? '28mm' : '22mm'}; object-fit: contain; margin-bottom: 6px; }
            .store-name { font-size: ${m.storeNameSize}; font-weight: 900; text-transform: uppercase; }
            .doc-type {
              background: #000;
              color: #fff;
              display: inline-block;
              padding: 4px 12px;
              font-weight: 900;
              margin-top: 8px;
              border-radius: 4px;
              font-size: ${m.totalsSize};
            }
            .info-grid { display: ${m.isOffice ? 'grid' : 'block'}; grid-template-cols: 1fr 1fr; gap: 16px; margin: 12px 0; font-size: ${m.fontSize}; }
            .info-right { text-align: ${m.isOffice ? 'right' : 'left'}; margin-top: ${m.isOffice ? '0' : '6px'}; }
            .items-table { width: 100%; border-collapse: collapse; margin: 12px 0; }
            .items-table th { text-align: left; border-bottom: 2px solid #000; padding: 6px 3px; text-transform: uppercase; font-size: ${m.subFontSize}; }
            .items-table td { padding: 5px 3px; border-bottom: 1px solid #ddd; font-size: ${m.fontSize}; vertical-align: top; }
            .total-section { margin-top: 12px; text-align: right; break-inside: avoid; page-break-inside: avoid; }
            .total-row { display: flex; justify-content: flex-end; align-items: baseline; gap: 12px; margin: 4px 0; font-size: ${m.fontSize}; }
            .total-row.grand { font-size: ${m.totalsSize}; font-weight: 900; border-top: 2px solid #000; padding-top: 6px; margin-top: 8px; }
            .disclaimer { margin-top: 20px; font-size: ${m.subFontSize}; font-style: italic; text-align: center; border: 1px dashed #666; padding: 8px; break-inside: avoid; page-break-inside: avoid; }
            tr { break-inside: avoid; page-break-inside: avoid; }
            @media print {
              ${m.pageRule}
              body { margin: 0 auto; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            ${ticketConfig?.showLogo && ticketConfig?.logo ? `<img src="${escapeHtml(ticketConfig.logo)}" class="logo" />` : ''}
            <div class="store-name">${escapeHtml(ticketConfig?.storeName || 'TIENDA')}</div>
            ${ticketConfig?.address ? `<div>${escapeHtml(ticketConfig.address)}</div>` : ''}
            <div>${ticketConfig?.phone ? `Tel: ${escapeHtml(ticketConfig.phone)}` : ''} ${ticketConfig?.rnc ? `| ${escapeHtml(taxIdLabel)}: ${escapeHtml(ticketConfig.rnc)}` : ''}</div>
            <div class="doc-type">COTIZACIÓN / PRESUPUESTO</div>
          </div>

          <div class="info-grid">
            <div>
              <strong>CLIENTE:</strong><br/>
              ${escapeHtml(quot.customerName || 'Cliente')}<br/>
              Cotización #: ${escapeHtml((quot.id ?? '').toString().slice(-8))}
            </div>
            <div class="info-right">
              <strong>FECHA:</strong> ${formatPrintDate(quot.createdAt)}<br/>
              <strong>VENCE:</strong> ${formatPrintDate(quot.validUntil)}<br/>
              <strong>ESTADO:</strong> Pendiente
            </div>
          </div>

          <table class="items-table">
            <thead>
              <tr>
                <th>Descripción</th>
                <th style="text-align: center; white-space: nowrap;">Cant.</th>
                <th style="text-align: right; white-space: nowrap;">Precio</th>
                <th style="text-align: right; white-space: nowrap;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${quotItems.map(item => {
                const qty = Number(item.quantity || 0);
                const price = Number(item.price || 0);
                return `
                  <tr>
                     <td>${escapeHtml(item.name || 'Producto')}</td>
                     <td style="text-align: center; white-space: nowrap;">${qty}</td>
                     <td style="text-align: right; white-space: nowrap;">$${price.toFixed(2)}</td>
                     <td style="text-align: right; white-space: nowrap;">$${(price * qty).toFixed(2)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>

          <div class="total-section">
            <div class="total-row">
              <span>Subtotal:</span>
              <span style="min-width: 80px; font-weight: bold;">$${quotSubtotal.toFixed(2)}</span>
            </div>
            ${quotItbis > 0 ? `
              <div class="total-row">
                <span>${escapeHtml(quotTaxName)} (${quotTaxRate}%):</span>
                <span style="min-width: 80px; font-weight: bold;">$${quotItbis.toFixed(2)}</span>
              </div>
            ` : ''}
            <div class="total-row grand">
              <span>TOTAL RD$:</span>
              <span style="min-width: 95px;">$${quotTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div class="disclaimer">
            Esta cotización es válida por 15 días a partir de la fecha de emisión.
            Precios sujetos a cambios sin previo aviso según disponibilidad de inventario.
            Este documento no representa un comprobante fiscal final.
          </div>

          <div style="text-align: center; margin-top: 24px; font-size: 10px; color: #555;">
            Generado por Y.G Facturación - ${new Date().toLocaleString()}
          </div>
        </body>
      </html>
    `;

    printHTML(html);
  };

  const convertQuotationToCart = (quotation: Quotation) => {
    setCart(ensureCartItemIds(quotation.items));
    if (quotation.customerId) setSelectedCustomerId(quotation.customerId);
    setCurrentView('ventas');
    setViewingQuotation(null);
    showMessage('Cotización cargada al carrito', 'success');
  };

  const handleRecallAccount = (account: OpenAccount) => {
    if (cart.length > 0) {
      setConfirmDialog({
        text: 'Ya tienes productos en el carrito. ¿Deseas COMBINARLOS con esta cuenta abierta?',
        onConfirm: () => {
          setCart(prev => ensureCartItemIds([...prev, ...account.items]));
          setOpenAccounts(prev => prev.filter(a => a.id !== account.id));
          if (account.customerId) setSelectedCustomerId(account.customerId);
          if (account.employeeName) setCurrentSaleEmployeeName(account.employeeName);
          showMessage(`Cuenta "${account.name}" cargada`, 'success');
        }
      });
    } else {
      setCart(ensureCartItemIds(account.items));
      setOpenAccounts(prev => prev.filter(a => a.id !== account.id));
      if (account.customerId) setSelectedCustomerId(account.customerId);
      if (account.employeeName) setCurrentSaleEmployeeName(account.employeeName);
      showMessage(`Cuenta "${account.name}" cargada`, 'success');
    }
  };

  const handleDeleteAccount = (id: number) => {
    const acc = openAccounts.find(a => a.id === id);
    setConfirmDialog({
      text: `¿Estás seguro de que deseas ELIMINAR la cuenta "${acc?.name}"? Esta acción no se puede deshacer.`,
      onConfirm: () => {
        setOpenAccounts(prev => prev.filter(a => a.id !== id));
        showMessage('Cuenta en espera eliminada', 'info');
      }
    });
  };
  
  const change = Math.max(0, (parseFloat(paidAmount) || 0) - total);

  const handleCancelSale = (sale: Sale) => {
    if (sale.status === 'cancelada') {
      showMessage('Esta factura ya está cancelada', 'error');
      return;
    }

    setConfirmDialog({
      text: `¿Estás seguro de que deseas cancelar la factura #${sale.id.toString().slice(-6)}? El stock será restaurado.`,
      onConfirm: () => {
        // 1. Restaurar stock sin mutar objetos existentes y sincronizar con la nube
        const updatedProductsToSync: any[] = [];
        setProductsList(prev => prev.map(p => {
          const restoredQty = sale.items.reduce((sum: number, saleItem: any) => {
            const directMatch = String(p.id) === String(saleItem.id) || (saleItem.barcode && p.barcode && String(p.barcode) === String(saleItem.barcode));
            let qty = directMatch ? Number(saleItem.quantity || 0) : 0;
            if (Array.isArray(saleItem.promoProducts)) {
              const linked = saleItem.promoProducts.find((lp: any) => String(lp.id) === String(p.id));
              if (linked) qty += Number(linked.quantity || 1) * Number(saleItem.quantity || 0);
            }
            return sum + qty;
          }, 0);
          if (restoredQty > 0 && p.useInventory) {
            const nextStock = Number(p.currentStock ?? p.stock ?? 0) + restoredQty;
            const updatedProd = { ...p, currentStock: nextStock, stock: nextStock };
            updatedProductsToSync.push(updatedProd);
            return updatedProd;
          }
          return p;
        }));
        updatedProductsToSync.forEach(up => cloudSync.saveProduct(up));

        // 2. Actualizar estado de la venta
        const updatedSale = { ...sale, status: 'cancelada' as const };
        setSalesHistory(prev => prev.map(s => s.id === sale.id ? updatedSale : s));
        
        // 3. Sincronizar con la nube si aplica
        cloudSync.saveSale(updatedSale);
        
        showMessage('Factura cancelada y stock restaurado', 'success');
      }
    });
  };

  const handleReturnItem = (sale: Sale, itemIndex: number, returnQty: number) => {
    const item = sale.items[itemIndex];
    if (returnQty > item.quantity) {
      showMessage('La cantidad a devolver excede lo vendido', 'error');
      return;
    }

    setConfirmDialog({
      text: `¿Deseas procesar la devolución de ${returnQty} unidades de "${item.name}"?`,
      onConfirm: () => {
        // 1. Restaurar stock del item devuelto (o productos incluidos en promoción) y sincronizar con la nube
        const returnedUpdatedProducts: any[] = [];
        setProductsList(prev => prev.map(p => {
          const matches = String(p.id) === String(item.id) || (item.barcode && p.barcode && String(p.barcode) === String(item.barcode));
          const linkedPromo = Array.isArray((item as any).promoProducts)
            ? (item as any).promoProducts.find((lp: any) => String(lp.id) === String(p.id))
            : null;
          const addQty = (matches ? returnQty : 0) + (linkedPromo ? Number(linkedPromo.quantity || 1) * returnQty : 0);
          if (addQty > 0 && p.useInventory) {
            const nextStock = Number(p.currentStock ?? p.stock ?? 0) + addQty;
            const updatedProd = { ...p, currentStock: nextStock, stock: nextStock };
            returnedUpdatedProducts.push(updatedProd);
            return updatedProd;
          }
          return p;
        }));
        returnedUpdatedProducts.forEach(up => cloudSync.saveProduct(up));

        // 2. Actualizar venta (opcionalmente marcar como devuelta)
        const updatedSale = { ...sale, status: 'devuelta' as const };
        setSalesHistory(prev => prev.map(s => s.id === sale.id ? updatedSale : s));
        cloudSync.saveSale(updatedSale);

        showMessage('Devolución procesada y stock actualizado', 'success');
      }
    });
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setIsCheckoutOpen(true);
    setPaidAmount(total.toString());
  };

  const confirmSale = (action: 'print' | 'whatsapp' | 'none' | 'pdf') => {
    if (paymentMethod === 'financiamiento') {
      if (!selectedCustomerId) {
        showMessage('Debe seleccionar un cliente para el financiamiento', 'error');
        return;
      }
      if (financingForm.downPayment >= total) {
        showMessage('El enganche no puede ser igual o mayor al total. Para pago total use Efectivo/Tarjeta.', 'error');
        return;
      }
      if (financingForm.installments < 1) {
        showMessage('Debe especificar al menos 1 cuota para el financiamiento', 'error');
        return;
      }
      const totalCalculated = financingForm.downPayment + (financingForm.installments * (financingForm.installmentAmount || 0));
      if (totalCalculated > total + 0.01) { // Allowing tiny floating point diff
        showMessage(`El enganche + cuotas (${totalCalculated.toFixed(2)}) no pueden exceder el total de la venta (${total.toFixed(2)})`, 'error');
        return;
      }
    }

    if (paymentMethod === 'tarjeta') {
      if (!cardForm.reference) {
        showMessage('Referencia de pago obligatoria', 'error');
        return;
      }
    }

    if (paymentMethod === 'dolares') {
      const received = parseFloat(usdPaidAmount);
      if (isNaN(received) || received < (total / usdRate)) {
        showMessage('Monto en dólares insuficiente o inválido', 'error');
        return;
      }
    }

    const newSale = {
      id: Date.now(),
      date: new Date().toISOString(),
      items: [...cart],
      subtotal: subtotalAfterDiscount,
      discount: customerDiscountAmount,
      itbis: itbisAmount,
      taxName,
      taxRate,
      tipAmount: tipAmount,
      total: total,
      paymentMethod: paymentMethod,
      cashier: currentUser?.name || currentUser?.username || 'Cajero',
      customerId: selectedCustomerId,
      note: saleNote,
      status: 'completada' as const,
      transferInfo: paymentMethod === 'transferencia' ? { ...transferForm } : null,
      cardInfo: paymentMethod === 'tarjeta' ? { ...cardForm } : null,
      usdInfo: paymentMethod === 'dolares' ? {
        rate: usdRate,
        received: parseFloat(usdPaidAmount),
        changeDop: parseFloat(usdPaidAmount) * usdRate - total
      } : null,
      employeeName: currentSaleEmployeeName || undefined
    };
    
    setSalesHistory(prev => [newSale, ...prev]);
    cloudSync.saveSale(newSale);

    // Handle Post-Sale Actions
    if (action === 'print') {
      handlePrintReceipt(newSale);
    } else if (action === 'whatsapp') {
      handleSendWhatsApp(newSale);
    } else if (action === 'pdf') {
      handleDownloadInvoicePDF(newSale);
    }

    // Handle Financing
    if (paymentMethod === 'financiamiento') {
      if (!selectedCustomerId) {
        showMessage('Debe seleccionar un cliente para el financiamiento', 'error');
        return;
      }
      const initialRemaining = Math.max(0, Math.round(((total - financingForm.downPayment) + Number.EPSILON) * 100) / 100);
      const newFinancing: Financing = {
        id: Date.now(),
        customerId: selectedCustomerId,
        customerName: customersList.find(c => c.id === selectedCustomerId)?.name || 'Cliente',
        totalAmount: total,
        remainingAmount: initialRemaining,
        downPayment: financingForm.downPayment,
        installmentsCount: financingForm.installments,
        installmentsFrequency: financingForm.frequency,
        startDate: new Date().toISOString(),
        status: initialRemaining <= 0.009 ? 'completado' : 'activo',
        payments: financingForm.downPayment > 0 ? [{
          id: Date.now() + 1,
          amount: financingForm.downPayment,
          date: new Date().toISOString(),
          note: 'Enganche Inicial',
          method: 'efectivo'
        }] : [],
        items: [...cart]
      };
      setFinancingsList(prev => [newFinancing, ...prev]);
      cloudSync.saveFinancing(newFinancing);
    }

    setTipPercentage(0); // Reset tip after sale
    setSelectedCustomerId(null); // Reset selected customer
    setSaleNote(''); // Reset note
    setCardForm({ reference: '' }); // Reset card form
    setTransferForm({ reference: '', bank: '' }); // Reset transfer form
    setUsdPaidAmount(''); // Reset USD amount
    setFinancingForm({ downPayment: 0, installments: 4, frequency: 'semanal' }); // Reset financing form
    
    // Update inventory if enabled and sync to cloud
    const updatedAfterSale: any[] = [];
    setProductsList(prev => prev.map(p => {
      const totalCartQty = cart.reduce((sum, item) => {
        let qty = String(item.id) === String(p.id) ? item.quantity : 0;
        if (Array.isArray(item.promoProducts)) {
          const linked = item.promoProducts.find(lp => String(lp.id) === String(p.id));
          if (linked) qty += Number(linked.quantity || 1) * item.quantity;
        }
        return sum + qty;
      }, 0);
      if (totalCartQty > 0 && p.useInventory !== false) {
        const nextStock = Math.max(0, Number(p.stock ?? p.currentStock ?? 0) - totalCartQty);
        const updatedProd = { ...p, stock: nextStock, currentStock: nextStock };
        updatedAfterSale.push(updatedProd);
        return updatedProd;
      }
      return p;
    }));
    updatedAfterSale.forEach(up => cloudSync.saveProduct(up));

    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      setIsCheckoutOpen(false);
      setCart([]);
      setPaidAmount('');
      setCurrentSaleEmployeeName(null);
    }, 2000);
  };

  const handleDirectQuickCharge = () => {
    const amountNum = parseFloat(quickChargeForm.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      showMessage('Por favor ingresa un monto válido mayor a 0', 'error');
      return;
    }

    if (quickChargeForm.paymentMethod === 'tarjeta' && !quickChargeForm.reference.trim()) {
      showMessage('Por favor ingresa el número o referencia de tarjeta', 'error');
      return;
    }

    if (quickChargeForm.paymentMethod === 'dolares') {
      const usdReceived = parseFloat(quickChargeForm.receivedAmount);
      if (isNaN(usdReceived) || usdReceived < (amountNum / usdRate)) {
        showMessage(`Monto en dólares insuficiente. Mínimo: $${(amountNum / usdRate).toFixed(2)} USD`, 'error');
        return;
      }
    }

    if (quickChargeForm.paymentMethod === 'efectivo') {
      const cashReceived = parseFloat(quickChargeForm.receivedAmount);
      if (!isNaN(cashReceived) && cashReceived < amountNum) {
        showMessage('El efectivo recibido no puede ser menor al monto a cobrar', 'error');
        return;
      }
    }

    const conceptText = quickChargeForm.concept.trim() || 'Cobro Directo / Monto Libre';

    const quickItem: CartItem = {
      id: Date.now(),
      cartItemId: `quick-${Date.now()}`,
      name: conceptText,
      price: amountNum,
      costPrice: 0,
      quantity: 1
    };

    const newSale = {
      id: Date.now(),
      date: new Date().toISOString(),
      items: [quickItem],
      subtotal: amountNum,
      discount: 0,
      itbis: 0,
      tipAmount: 0,
      total: amountNum,
      paymentMethod: quickChargeForm.paymentMethod,
      cashier: currentUser?.name || currentUser?.username || 'Cajero',
      customerId: selectedCustomerId,
      note: `Cobro Rápido / Libre: ${conceptText}`,
      status: 'completada' as const,
      transferInfo: quickChargeForm.paymentMethod === 'transferencia' ? { 
        bank: quickChargeForm.bank || 'Banco Popular', 
        reference: quickChargeForm.reference.trim() 
      } : null,
      cardInfo: quickChargeForm.paymentMethod === 'tarjeta' ? { 
        reference: quickChargeForm.reference.trim() 
      } : null,
      usdInfo: quickChargeForm.paymentMethod === 'dolares' ? {
        rate: usdRate,
        received: parseFloat(quickChargeForm.receivedAmount) || (amountNum / usdRate),
        changeDop: Math.max(0, ((parseFloat(quickChargeForm.receivedAmount) || (amountNum / usdRate)) * usdRate) - amountNum)
      } : null,
      employeeName: currentSaleEmployeeName || undefined
    };

    setSalesHistory(prev => [newSale, ...prev]);
    cloudSync.saveSale(newSale);

    if (quickChargeForm.printTicket) {
      handlePrintReceipt(newSale);
    }

    setShowQuickChargeDialog(false);
    setShowSuccess(true);

    const cashRec = parseFloat(quickChargeForm.receivedAmount);
    const changeMsg = quickChargeForm.paymentMethod === 'efectivo' && !isNaN(cashRec) && cashRec > amountNum 
      ? ` (Cambio: $${(cashRec - amountNum).toFixed(2)})` 
      : '';

    setQuickChargeForm({
      amount: '',
      concept: 'Cobro Directo / Monto Libre',
      paymentMethod: 'efectivo',
      receivedAmount: '',
      reference: '',
      bank: 'Banco Popular',
      printTicket: true
    });

    setTimeout(() => {
      setShowSuccess(false);
    }, 2000);

    showMessage(`¡Cobro de $${amountNum.toFixed(2)} procesado exitosamente!${changeMsg}`, 'success');
  };

  const handleAddQuickChargeToCart = () => {
    const amountNum = parseFloat(quickChargeForm.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      showMessage('Por favor ingresa un monto válido mayor a 0', 'error');
      return;
    }
    const conceptText = quickChargeForm.concept.trim() || 'Cobro Directo / Monto Libre';

    addToCart({
      id: Date.now(),
      name: conceptText,
      sellPrice: amountNum,
      costPrice: 0,
      stock: 999,
      useInventory: false
    });

    setShowQuickChargeDialog(false);
    setQuickChargeForm({
      amount: '',
      concept: 'Cobro Directo / Monto Libre',
      paymentMethod: 'efectivo',
      receivedAmount: '',
      reference: '',
      bank: 'Banco Popular',
      printTicket: true
    });
    showMessage(`Monto de $${amountNum.toFixed(2)} agregado a la factura`, 'success');
  };

  const inventoryStats = useMemo(() => {
    if (!Array.isArray(productsList)) return { totalProducts: 0, lowStockCount: 0, totalValue: 0 };
    
    const totalProducts = productsList.length;
    const lowStockCount = productsList.filter(p => 
      p && (p.useInventory !== false) && 
      (p.stock !== undefined ? p.stock : p.currentStock || 0) <= (p.minStock || 0)
    ).length;
    const totalValue = productsList.reduce((sum, p) => {
      if (!p) return sum;
      const stock = p.stock !== undefined ? p.stock : (p.currentStock || 0);
      const cost = p.costPrice || (p.price * 0.7) || 0;
      return sum + (cost * stock);
    }, 0);
    return { totalProducts, lowStockCount, totalValue };
  }, [productsList]);

  const pendingReminders = useMemo(() => {
    const today = new Date();
    return financingsList.filter(f => {
      if (f.status === 'completado' || f.remainingAmount <= 0) return false;
      
      const lastPaymentDate = f.payments.length > 0 
        ? f.payments[f.payments.length - 1].date
        : f.startDate;
      
      const lastDate = new Date(lastPaymentDate);
      const daysToAdd = f.installmentsFrequency === 'semanal' ? 7 
        : f.installmentsFrequency === 'quincenal' ? 15 
        : 30;
        
      const nextDate = new Date(lastDate);
      nextDate.setDate(nextDate.getDate() + daysToAdd);
      
      return nextDate <= today;
    });
  }, [financingsList]);

  const roundMoney = (val: number) => Math.round((Number(val) + Number.EPSILON) * 100) / 100;

  const getFinancingFolderKey = (f: Financing): string => {
    if (f.customerId !== undefined && f.customerId !== null && String(f.customerId).trim() !== '') {
      return `id:${String(f.customerId)}`;
    }
    return `name:${(f.customerName || 'Cliente').trim().toLowerCase()}`;
  };

  const clientFinancingFolders = useMemo<ClientFinancingFolder[]>(() => {
    const map = new Map<string, Financing[]>();
    financingsList.forEach(f => {
      const key = getFinancingFolderKey(f);
      const existing = map.get(key);
      if (existing) existing.push(f);
      else map.set(key, [f]);
    });

    const folders: ClientFinancingFolder[] = [];
    map.forEach((items, folderKey) => {
      const sortedNewest = [...items].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
      const first = sortedNewest[0];
      const customer = customersList.find(c =>
        (first.customerId !== undefined && first.customerId !== null && String(c.id) === String(first.customerId)) ||
        c.name.trim().toLowerCase() === (first.customerName || '').trim().toLowerCase()
      );
      const pendingFinancings = [...items]
        .filter(f => roundMoney(f.remainingAmount) > 0.009 && f.status !== 'completado')
        .sort((a, b) => {
          const diff = new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
          return diff !== 0 ? diff : Number(a.id) - Number(b.id);
        });

      const totalFinanced = roundMoney(items.reduce((sum, f) => sum + (Number(f.totalAmount) || 0), 0));
      const totalRemaining = roundMoney(items.reduce((sum, f) => sum + Math.max(0, Number(f.remainingAmount) || 0), 0));
      const totalPaid = roundMoney(Math.max(0, totalFinanced - totalRemaining));
      const overdueCount = items.filter(f => f.status === 'atrasado' && roundMoney(f.remainingAmount) > 0.009).length;
      const activeCount = items.filter(f => f.status === 'activo' && roundMoney(f.remainingAmount) > 0.009).length;
      const completedCount = items.filter(f => f.status === 'completado' || roundMoney(f.remainingAmount) <= 0.009).length;
      const folderStatus: 'atrasado' | 'activo' | 'completado' =
        overdueCount > 0 ? 'atrasado' : (totalRemaining > 0.009 || activeCount > 0) ? 'activo' : 'completado';

      const allDates = items.flatMap(f => [f.startDate, ...(f.payments || []).map(p => p.date)]).filter(Boolean);
      const lastActivityDate = allDates.sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0] || first.startDate;

      folders.push({
        folderKey,
        customerId: customer?.id ?? first.customerId ?? null,
        customerName: customer?.name || first.customerName || 'Cliente',
        customer,
        financings: sortedNewest,
        pendingFinancings,
        totalFinanced,
        totalRemaining,
        totalPaid,
        activeCount,
        overdueCount,
        completedCount,
        folderStatus,
        lastActivityDate
      });
    });

    return folders.sort((a, b) => {
      const aHasDebt = a.totalRemaining > 0.009 ? 1 : 0;
      const bHasDebt = b.totalRemaining > 0.009 ? 1 : 0;
      if (aHasDebt !== bHasDebt) return bHasDebt - aHasDebt;
      if (a.overdueCount !== b.overdueCount) return b.overdueCount - a.overdueCount;
      return new Date(b.lastActivityDate).getTime() - new Date(a.lastActivityDate).getTime();
    });
  }, [financingsList, customersList]);

  const openClientFolder = (folderKey: string) => {
    const folder = clientFinancingFolders.find(f => f.folderKey === folderKey);
    setSelectedFolderKey(folderKey);
    setSelectedFinancingId(null);
    setSelectedDebtIds(folder ? folder.pendingFinancings.map(p => p.id) : []);
    setGroupedAbonoAmount('');
    setGroupedAbonoNote('');
  };

  const toggleDebtSelection = (financingId: string | number) => {
    setSelectedDebtIds(prev => {
      const exists = prev.some(id => String(id) === String(financingId));
      if (exists) return prev.filter(id => String(id) !== String(financingId));
      return [...prev, financingId];
    });
  };

  const handleGroupedAbono = (folder: ClientFinancingFolder) => {
    const targets = folder.pendingFinancings.filter(f =>
      selectedDebtIds.some(id => String(id) === String(f.id))
    );
    if (targets.length === 0) {
      showMessage('Seleccione o agrupe al menos una deuda pendiente', 'error');
      return;
    }

    const totalGroupedRemaining = roundMoney(targets.reduce((sum, f) => sum + Math.max(0, Number(f.remainingAmount) || 0), 0));
    const parsedAmount = roundMoney(parseFloat(groupedAbonoAmount));

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      showMessage('Ingrese un monto de abono válido mayor a 0', 'error');
      return;
    }
    if (parsedAmount > totalGroupedRemaining + 0.01) {
      showMessage(`El abono ($${parsedAmount.toFixed(2)}) excede la deuda agrupada ($${totalGroupedRemaining.toFixed(2)})`, 'error');
      return;
    }

    let remainingToDistribute = Math.min(parsedAmount, totalGroupedRemaining);
    const nowIso = new Date().toISOString();
    const baseTime = Date.now();
    const updatedMap = new Map<string, Financing>();
    const receiptContracts: FinancingReceiptContractItem[] = [];

    targets.forEach((f, idx) => {
      if (remainingToDistribute <= 0.009) return;
      const currentRem = roundMoney(Math.max(0, f.remainingAmount));
      const applied = roundMoney(Math.min(currentRem, remainingToDistribute));
      if (applied <= 0) return;

      const nextRem = roundMoney(Math.max(0, currentRem - applied));
      const isSettled = nextRem <= 0.009;
      const noteText = groupedAbonoNote.trim()
        ? `${groupedAbonoNote.trim()}${targets.length > 1 ? ` (Agrupado ${targets.length} deudas)` : ''}`
        : targets.length > 1
          ? `Abono agrupado (${targets.length} deudas)${isSettled ? ' - Saldado' : ''}`
          : isSettled
            ? 'Abono final - Cuenta saldada'
            : 'Abono de cuota';

      const newPayment: FinancingPayment = {
        id: baseTime + idx + 1,
        amount: applied,
        date: nowIso,
        note: noteText,
        method: abonoMethod
      };

      const nextStatus: 'activo' | 'completado' | 'atrasado' = isSettled ? 'completado' : f.status;
      const updatedFinancing: Financing = {
        ...f,
        remainingAmount: isSettled ? 0 : nextRem,
        status: nextStatus,
        payments: [...(f.payments || []), newPayment]
      };

      receiptContracts.push({
        financingId: f.id,
        amountApplied: applied,
        previousRemaining: currentRem,
        newRemaining: isSettled ? 0 : nextRem,
        statusAfter: nextStatus
      });

      updatedMap.set(String(f.id), updatedFinancing);
      remainingToDistribute = roundMoney(remainingToDistribute - applied);
    });

    if (updatedMap.size === 0) return;

    const nextFinancingsList = financingsList.map(item => updatedMap.get(String(item.id)) || item);
    setFinancingsList(nextFinancingsList);
    updatedMap.forEach(uf => cloudSync.saveFinancing(uf));

    setSelectedDebtIds(prev => prev.filter(id => {
      const uf = updatedMap.get(String(id));
      return !uf || uf.remainingAmount > 0.009;
    }));
    const noteSnapshot = groupedAbonoNote.trim();
    setGroupedAbonoAmount('');
    setGroupedAbonoNote('');

    const appliedTotal = roundMoney(Math.min(parsedAmount, totalGroupedRemaining));
    const remainingSelectedAfter = roundMoney(Math.max(0, totalGroupedRemaining - appliedTotal));
    const totalClientRemainingAfter = roundMoney(
      nextFinancingsList
        .filter(item => getFinancingFolderKey(item) === folder.folderKey)
        .reduce((sum, item) => sum + Math.max(0, Number(item.remainingAmount) || 0), 0)
    );

    setLastFinancingReceipt({
      receiptId: `ABN-${baseTime.toString().slice(-6)}`,
      date: nowIso,
      customerId: folder.customerId,
      customerName: folder.customerName,
      customerPhone: folder.customer?.phone || '',
      customerRnc: folder.customer?.rnc || '',
      cashier: currentUser?.name || currentUser?.username || 'Cajero',
      paymentMethod: abonoMethod,
      note: noteSnapshot || (receiptContracts.length > 1 ? `Abono agrupado (${receiptContracts.length} contratos)` : 'Abono a financiamiento'),
      isFullPayoff: remainingSelectedAfter <= 0.009,
      isGrouped: targets.length > 1,
      amountPaid: appliedTotal,
      previousSelectedDebt: totalGroupedRemaining,
      remainingSelectedDebt: remainingSelectedAfter,
      totalClientRemainingAfter,
      contracts: receiptContracts
    });

    showMessage(`Abono de $${appliedTotal.toFixed(2)} aplicado a ${updatedMap.size} financiamiento(s)`, 'success');
  };

  const handleSettleGroupedDebts = (folder: ClientFinancingFolder, customTargets?: Financing[]) => {
    const targets = customTargets ?? folder.pendingFinancings.filter(f =>
      selectedDebtIds.some(id => String(id) === String(f.id))
    );
    if (targets.length === 0) {
      showMessage('No hay deudas pendientes seleccionadas para saldar', 'error');
      return;
    }

    const totalToSettle = roundMoney(targets.reduce((sum, f) => sum + Math.max(0, Number(f.remainingAmount) || 0), 0));
    if (totalToSettle <= 0.009) return;

    setConfirmDialog({
      text: `¿Confirmas saldar ${targets.length === 1 ? 'el financiamiento seleccionado' : `las ${targets.length} deudas agrupadas`} de ${folder.customerName} por un total de $${totalToSettle.toFixed(2)} (${abonoMethod.toUpperCase()})?`,
      onConfirm: () => {
        const nowIso = new Date().toISOString();
        const baseTime = Date.now();
        const updatedMap = new Map<string, Financing>();
        const receiptContracts: FinancingReceiptContractItem[] = [];

        targets.forEach((f, idx) => {
          const payoff = roundMoney(Math.max(0, f.remainingAmount));
          if (payoff <= 0) return;
          const noteText = groupedAbonoNote.trim()
            ? `${groupedAbonoNote.trim()} (Saldo total)`
            : targets.length > 1
              ? `Saldo total de deudas agrupadas (${targets.length})`
              : 'Saldo total de financiamiento';

          const newPayment: FinancingPayment = {
            id: baseTime + idx + 1,
            amount: payoff,
            date: nowIso,
            note: noteText,
            method: abonoMethod
          };

          updatedMap.set(String(f.id), {
            ...f,
            remainingAmount: 0,
            status: 'completado',
            payments: [...(f.payments || []), newPayment]
          });

          receiptContracts.push({
            financingId: f.id,
            amountApplied: payoff,
            previousRemaining: payoff,
            newRemaining: 0,
            statusAfter: 'completado'
          });
        });

        const nextFinancingsList = financingsList.map(item => updatedMap.get(String(item.id)) || item);
        setFinancingsList(nextFinancingsList);
        updatedMap.forEach(uf => cloudSync.saveFinancing(uf));

        setSelectedDebtIds(prev => prev.filter(id => !updatedMap.has(String(id))));
        const noteSnapshot = groupedAbonoNote.trim();
        setGroupedAbonoAmount('');
        setGroupedAbonoNote('');

        const totalClientRemainingAfter = roundMoney(
          nextFinancingsList
            .filter(item => getFinancingFolderKey(item) === folder.folderKey)
            .reduce((sum, item) => sum + Math.max(0, Number(item.remainingAmount) || 0), 0)
        );

        setLastFinancingReceipt({
          receiptId: `ABN-${baseTime.toString().slice(-6)}`,
          date: nowIso,
          customerId: folder.customerId,
          customerName: folder.customerName,
          customerPhone: folder.customer?.phone || '',
          customerRnc: folder.customer?.rnc || '',
          cashier: currentUser?.name || currentUser?.username || 'Cajero',
          paymentMethod: abonoMethod,
          note: noteSnapshot || (targets.length > 1 ? `Saldo total de deudas agrupadas (${targets.length})` : 'Saldo total de financiamiento'),
          isFullPayoff: true,
          isGrouped: targets.length > 1,
          amountPaid: totalToSettle,
          previousSelectedDebt: totalToSettle,
          remainingSelectedDebt: 0,
          totalClientRemainingAfter,
          contracts: receiptContracts
        });

        showMessage(`¡Deudas de ${folder.customerName} saldadas por completo ($${totalToSettle.toFixed(2)})!`, 'success');
      }
    });
  };

  const buildReceiptFromHistoryPayment = (f: Financing, payment: FinancingPayment): FinancingReceiptData => {
    const folderKey = getFinancingFolderKey(f);
    const customer = customersList.find(c =>
      (f.customerId !== undefined && f.customerId !== null && String(c.id) === String(f.customerId)) ||
      c.name.trim().toLowerCase() === (f.customerName || '').trim().toLowerCase()
    );

    const paymentsChrono = [...(f.payments || [])].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    let paidBefore = 0;
    for (const p of paymentsChrono) {
      if (String(p.id) === String(payment.id) && p.date === payment.date) break;
      paidBefore = roundMoney(paidBefore + (Number(p.amount) || 0));
    }

    const previousRemaining = roundMoney(Math.max(0, (Number(f.totalAmount) || 0) - paidBefore));
    const applied = roundMoney(Number(payment.amount) || 0);
    const newRemaining = roundMoney(Math.max(0, previousRemaining - applied));
    const totalClientRemainingAfter = roundMoney(
      financingsList
        .filter(item => getFinancingFolderKey(item) === folderKey)
        .reduce((sum, item) => sum + Math.max(0, Number(item.remainingAmount) || 0), 0)
    );

    return {
      receiptId: `ABN-${String(payment.id || Date.now()).slice(-6)}`,
      date: payment.date,
      customerId: customer?.id ?? f.customerId ?? null,
      customerName: customer?.name || f.customerName || 'Cliente',
      customerPhone: customer?.phone || '',
      customerRnc: customer?.rnc || '',
      cashier: currentUser?.name || currentUser?.username || 'Cajero',
      paymentMethod: payment.method || 'efectivo',
      note: payment.note || 'Abono de cuota',
      isFullPayoff: newRemaining <= 0.009,
      isGrouped: false,
      amountPaid: applied,
      previousSelectedDebt: previousRemaining,
      remainingSelectedDebt: newRemaining,
      totalClientRemainingAfter,
      contracts: [
        {
          financingId: f.id,
          amountApplied: applied,
          previousRemaining,
          newRemaining,
          statusAfter: newRemaining <= 0.009 ? 'completado' : f.status
        }
      ]
    };
  };

  const handlePrintFinancingReceipt = (receipt: FinancingReceiptData) => {
    if (!receipt) return;
    const m = getPrintLayoutMetrics();
    const titleLabel = receipt.isFullPayoff ? 'RECIBO DE SALDO TOTAL' : 'RECIBO DE ABONO';
    const hasExtraFolderDebt = receipt.totalClientRemainingAfter > receipt.remainingSelectedDebt + 0.009;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${titleLabel} #${escapeHtml(receipt.receiptId)}</title>
          <style>
            *, *::before, *::after { box-sizing: border-box; }
            html, body { margin: 0 auto; padding: 0; background: #fff; color: #000; }
            body {
              font-family: ${m.fontFamily};
              font-weight: ${m.fontWeight};
              width: 100%;
              max-width: ${m.maxWidth};
              padding: ${m.padding};
              font-size: ${m.fontSize};
              line-height: 1.35;
              overflow-wrap: anywhere;
            }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 10px; }
            .logo { max-width: ${m.isOffice ? '55mm' : (m.is58 ? '32mm' : '40mm')}; max-height: ${m.isOffice ? '28mm' : '22mm'}; object-fit: contain; margin-bottom: 5px; }
            .store-name { font-size: ${m.storeNameSize}; font-weight: bold; text-transform: uppercase; }
            .store-info { font-size: ${m.subFontSize}; color: #222; }
            .doc-title { font-size: ${m.isOffice ? '18px' : '14px'}; font-weight: 900; text-transform: uppercase; margin: 6px 0 2px; letter-spacing: 0.4px; }
            .meta { border-bottom: 1px dashed #666; padding-bottom: 8px; margin-bottom: 8px; }
            .row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; margin: 3px 0; }
            .row span:last-child { flex-shrink: 0; white-space: nowrap; text-align: right; font-weight: bold; }
            .table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: ${m.subFontSize}; }
            .table th { text-align: left; border-bottom: 1.5px solid #000; padding: 4px 2px; text-transform: uppercase; }
            .table td { padding: 4px 2px; border-bottom: 1px solid #ddd; }
            .summary-box { border: 2px solid #000; padding: 8px; margin-top: 10px; break-inside: avoid; page-break-inside: avoid; }
            .big-row { display: flex; justify-content: space-between; align-items: baseline; font-weight: 900; font-size: ${m.totalsSize}; margin-top: 6px; padding-top: 6px; border-top: 1px dashed #000; }
            .footer { border-top: 1px dashed #000; padding-top: 10px; margin-top: 14px; text-align: center; font-size: ${m.subFontSize}; }
            .signature { border-top: 1px solid #000; width: ${m.isOffice ? '65mm' : '44mm'}; margin: 26px auto 4px; padding-top: 4px; text-align: center; font-size: ${m.subFontSize}; }
            @media print {
              ${m.pageRule}
              body { margin: 0 auto; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            ${ticketConfig?.showLogo && ticketConfig?.logo ? `<img src="${escapeHtml(ticketConfig.logo)}" class="logo" />` : ''}
            <div class="store-name">${escapeHtml(ticketConfig?.storeName || 'Y.G FACTURACIÓN')}</div>
            <div class="store-info">
              ${ticketConfig?.address ? `${escapeHtml(ticketConfig.address)}<br>` : ''}
              ${ticketConfig?.phone ? `Tel: ${escapeHtml(ticketConfig.phone)} ` : ''}
              ${ticketConfig?.rnc ? `| ${escapeHtml(taxIdLabel)}: ${escapeHtml(ticketConfig.rnc)}` : ''}
            </div>
            <div class="doc-title">${titleLabel}</div>
          </div>

          <div class="meta">
            <div class="row"><span>RECIBO Nº:</span><span>#${escapeHtml(receipt.receiptId)}</span></div>
            <div class="row"><span>FECHA:</span><span>${formatPrintDateTime(receipt.date)}</span></div>
            <div class="row"><span>CLIENTE:</span><span>${escapeHtml(receipt.customerName)}</span></div>
            ${receipt.customerPhone ? `<div class="row"><span>TELÉFONO:</span><span>${escapeHtml(receipt.customerPhone)}</span></div>` : ''}
            <div class="row"><span>MÉTODO PAGO:</span><span style="text-transform: uppercase;">${escapeHtml(receipt.paymentMethod)}</span></div>
            <div class="row"><span>CAJERO:</span><span>${escapeHtml(receipt.cashier)}</span></div>
            ${receipt.note ? `<div style="margin-top: 5px;"><strong>CONCEPTO:</strong> ${escapeHtml(receipt.note)}</div>` : ''}
          </div>

          <table class="table">
            <thead>
              <tr>
                <th>CONTRATO</th>
                <th style="text-align: right;">ABONO</th>
                <th style="text-align: right;">RESTANTE</th>
              </tr>
            </thead>
            <tbody>
              ${receipt.contracts.map(c => `
                <tr>
                  <td>#${escapeHtml(String(c.financingId).slice(-6))}</td>
                  <td style="text-align: right;">$${c.amountApplied.toFixed(2)}</td>
                  <td style="text-align: right;">$${c.newRemaining.toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="summary-box">
            <div class="row">
              <span>SALDO ANTERIOR:</span>
              <span>$${receipt.previousSelectedDebt.toFixed(2)}</span>
            </div>
            <div class="row">
              <span>MONTO ABONADO:</span>
              <span>$${receipt.amountPaid.toFixed(2)}</span>
            </div>
            <div class="big-row">
              <span>QUEDA DEBIENDO:</span>
              <span>$${receipt.remainingSelectedDebt.toFixed(2)}${receipt.remainingSelectedDebt <= 0.009 ? ' (SALDADO)' : ''}</span>
            </div>
            ${hasExtraFolderDebt ? `
            <div class="row" style="margin-top: 6px; padding-top: 4px; border-top: 1px dotted #666;">
              <span>SALDO TOTAL EN CARPETA:</span>
              <span>$${receipt.totalClientRemainingAfter.toFixed(2)}</span>
            </div>` : ''}
          </div>

          <div class="signature">Firma / Recibido Conforme</div>

          <div class="footer">
            <strong>${escapeHtml(ticketConfig?.message || '¡Gracias por su pago!')}</strong><br>
            SISTEMA Y.G FACTURACIÓN
          </div>
        </body>
      </html>
    `;

    printHTML(html);
  };

  const handleDownloadFinancingReceiptPDF = (receipt: FinancingReceiptData) => {
    try {
      const doc = new jsPDF({
        unit: 'mm',
        format: 'a4',
        orientation: 'portrait'
      });

      const storeName = ticketConfig?.storeName || 'Y.G Facturación';
      const address = ticketConfig?.address || '';
      const phone = ticketConfig?.phone || '';
      const rnc = ticketConfig?.rnc || '';
      const message = ticketConfig?.message || '¡Gracias por su pago!';

      const primaryColor = [217, 119, 6]; // Amber 600
      const darkText = [31, 41, 55];
      const hasLogo = ticketConfig?.showLogo && ticketConfig?.logo;

      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(0, 0, 210, 6, 'F');

      let detailsY = 16;
      if (hasLogo) {
        try {
          const imgData = ticketConfig.logo;
          const format = imgData.includes('data:image/png') ? 'PNG' : 'JPEG';
          doc.addImage(imgData, format, 15, 10, 90, 22);
          detailsY = 36;
        } catch {
          detailsY = 16;
        }
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text(storeName.toUpperCase(), 15, detailsY);
      detailsY += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 100, 100);
      if (address) {
        doc.text(address, 15, detailsY);
        detailsY += 4;
      }
      if (phone || rnc) {
        doc.text(`Tel: ${phone || 'N/A'}${rnc ? ` | ${taxIdLabel}: ${rnc}` : ''}`, 15, detailsY);
        detailsY += 4;
      }

      // Box derecho info recibo
      doc.setFillColor(255, 251, 235);
      doc.roundedRect(126, 10, 69, 28, 3, 3, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text(receipt.isFullPayoff ? 'RECIBO DE SALDO' : 'RECIBO DE ABONO', 131, 18);

      doc.setFontSize(8.5);
      doc.setTextColor(60, 60, 60);
      doc.text(`Recibo Nº: #${receipt.receiptId}`, 131, 24);
      doc.text(`Fecha: ${new Date(receipt.date).toLocaleDateString()}`, 131, 29);
      doc.text(`Hora: ${new Date(receipt.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, 131, 34);

      let y = Math.max(48, detailsY + 4);

      // Bloque datos cliente
      doc.setFillColor(243, 244, 246);
      doc.roundedRect(15, y, 180, 22, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(darkText[0], darkText[1], darkText[2]);

      doc.text('CLIENTE:', 20, y + 7);
      doc.setFont('helvetica', 'normal');
      doc.text(receipt.customerName, 45, y + 7);

      doc.setFont('helvetica', 'bold');
      doc.text('TELÉFONO:', 20, y + 13);
      doc.setFont('helvetica', 'normal');
      doc.text(receipt.customerPhone || 'No registrado', 45, y + 13);

      doc.setFont('helvetica', 'bold');
      doc.text('MÉTODO PAGO:', 120, y + 7);
      doc.setFont('helvetica', 'normal');
      doc.text(receipt.paymentMethod.toUpperCase(), 153, y + 7);

      doc.setFont('helvetica', 'bold');
      doc.text('CAJERO:', 120, y + 13);
      doc.setFont('helvetica', 'normal');
      doc.text(receipt.cashier, 153, y + 13);

      if (receipt.note) {
        doc.setFont('helvetica', 'bold');
        doc.text('CONCEPTO:', 20, y + 19);
        doc.setFont('helvetica', 'normal');
        doc.text(receipt.note.slice(0, 75), 45, y + 19);
      }

      y += 28;

      // Tabla de contratos abonados
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(15, y, 180, 7.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(255, 255, 255);
      doc.text('CONTRATO', 20, y + 5.2);
      doc.text('SALDO ANTERIOR', 85, y + 5.2, { align: 'right' });
      doc.text('MONTO ABONADO', 135, y + 5.2, { align: 'right' });
      doc.text('QUEDA DEBIENDO', 190, y + 5.2, { align: 'right' });
      y += 7.5;

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(darkText[0], darkText[1], darkText[2]);

      receipt.contracts.forEach((c, idx) => {
        if (idx % 2 === 1) {
          doc.setFillColor(250, 250, 250);
          doc.rect(15, y, 180, 7, 'F');
        }
        doc.text(`Contrato #${String(c.financingId).slice(-6)}`, 20, y + 4.8);
        doc.text(`$${c.previousRemaining.toFixed(2)}`, 85, y + 4.8, { align: 'right' });
        doc.text(`$${c.amountApplied.toFixed(2)}`, 135, y + 4.8, { align: 'right' });
        doc.text(`$${c.newRemaining.toFixed(2)}`, 190, y + 4.8, { align: 'right' });
        y += 7;
      });

      y += 8;

      // Resumen destacado
      const hasExtraFolderDebt = receipt.totalClientRemainingAfter > receipt.remainingSelectedDebt + 0.009;
      const boxHeight = hasExtraFolderDebt ? 36 : 29;
      doc.setFillColor(255, 251, 235);
      doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.roundedRect(105, y, 90, boxHeight, 3, 3, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(75, 85, 99);
      doc.text('Saldo Anterior:', 110, y + 7);
      doc.text(`$${receipt.previousSelectedDebt.toFixed(2)}`, 190, y + 7, { align: 'right' });

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(22, 163, 74);
      doc.text('Monto Abonado Hoy:', 110, y + 14);
      doc.text(`$${receipt.amountPaid.toFixed(2)}`, 190, y + 14, { align: 'right' });

      doc.setFontSize(11);
      doc.setTextColor(receipt.remainingSelectedDebt <= 0.009 ? 22 : 220, receipt.remainingSelectedDebt <= 0.009 ? 163 : 38, receipt.remainingSelectedDebt <= 0.009 ? 74 : 38);
      doc.text('QUEDA DEBIENDO:', 110, y + 23);
      doc.text(
        `$${receipt.remainingSelectedDebt.toFixed(2)}${receipt.remainingSelectedDebt <= 0.009 ? ' (SALDADO)' : ''}`,
        190,
        y + 23,
        { align: 'right' }
      );

      if (hasExtraFolderDebt) {
        doc.setFontSize(8.5);
        doc.setTextColor(180, 83, 9);
        doc.text('Saldo Total Carpeta Cliente:', 110, y + 31);
        doc.text(`$${receipt.totalClientRemainingAfter.toFixed(2)}`, 190, y + 31, { align: 'right' });
      }

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text(message, 105, 278, { align: 'center' });
      doc.text('Y.G Facturación - Comprobante Oficial de Abono a Financiamiento', 105, 284, { align: 'center' });

      doc.save(`Recibo_Abono_${receipt.receiptId}.pdf`);
      showMessage('Recibo PDF descargado con éxito', 'success');
    } catch (err) {
      console.error('Error generando PDF de abono:', err);
      showMessage('Error al generar el recibo en PDF', 'error');
    }
  };

  const handleSendFinancingReceiptWhatsApp = (receipt: FinancingReceiptData) => {
    const rawDigits = (receipt.customerPhone || '').replace(/\D/g, '');
    let finalPhone = rawDigits;
    if (finalPhone.length === 10) {
      finalPhone = '1' + finalPhone;
    }

    const storeHeader = `*${(ticketConfig?.storeName || 'Y.G FACTURACIÓN').toUpperCase()}*\n`;
    const titleLine = receipt.isFullPayoff ? `✅ *RECIBO DE SALDO TOTAL* #${receipt.receiptId}\n` : `🧾 *RECIBO DE ABONO* #${receipt.receiptId}\n`;
    const metaLines =
      `📅 *Fecha:* ${new Date(receipt.date).toLocaleString()}\n` +
      `👤 *Cliente:* ${receipt.customerName}\n` +
      `💳 *Método:* ${receipt.paymentMethod.toUpperCase()}\n` +
      (receipt.note ? `📝 *Concepto:* ${receipt.note}\n` : '') +
      `--------------------------------\n`;

    let contractsLines = '';
    receipt.contracts.forEach(c => {
      contractsLines += `🔹 *Contrato #${String(c.financingId).slice(-6)}:* Abonó $${c.amountApplied.toFixed(2)} | Restante: *$${c.newRemaining.toFixed(2)}*\n`;
    });

    const hasExtraFolderDebt = receipt.totalClientRemainingAfter > receipt.remainingSelectedDebt + 0.009;
    const summaryLines =
      `--------------------------------\n` +
      `💵 *Saldo Anterior:* $${receipt.previousSelectedDebt.toFixed(2)}\n` +
      `✅ *MONTO ABONADO:* *$${receipt.amountPaid.toFixed(2)}*\n` +
      `📌 *QUEDA DEBIENDO:* *$${receipt.remainingSelectedDebt.toFixed(2)}*${receipt.remainingSelectedDebt <= 0.009 ? ' (SALDADO ✅)' : ''}\n` +
      (hasExtraFolderDebt ? `📂 *Total Pendiente en Carpeta:* *$${receipt.totalClientRemainingAfter.toFixed(2)}*\n` : '') +
      `\n${ticketConfig?.message || '¡Gracias por su pago!'}`;

    const encodedText = encodeURIComponent(storeHeader + titleLine + metaLines + contractsLines + summaryLines);
    const whatsappUrl = finalPhone
      ? `https://wa.me/${finalPhone}?text=${encodedText}`
      : `https://wa.me/?text=${encodedText}`;

    if (!finalPhone) {
      showMessage('Cliente sin teléfono guardado; elige el contacto en WhatsApp', 'info');
    }
    window.open(whatsappUrl, '_blank');
  };

  const handleSaveCashOut = () => {
    const amount = parseFloat(cashOutForm.amount);
    if (!amount || amount <= 0 || !cashOutForm.description) {
      showMessage('Ingrese un monto válido y una descripción', 'error');
      return;
    }

    const newCashOut: CashOut = {
      id: Date.now(),
      amount,
      description: cashOutForm.description,
      category: cashOutForm.category,
      date: new Date().toISOString(),
      cashier: currentUser?.name || currentUser?.username || 'Cajero'
    };

    setCashOutsList(prev => [newCashOut, ...prev]);
    setCashOutForm({ amount: '', description: '', category: 'Otros' });
    showMessage('Salida de dinero registrada con éxito', 'success');
    
    // Ofrecer impresión inmediata
    setConfirmDialog({
      text: '¿Deseas imprimir el recibo de esta salida de dinero?',
      onConfirm: () => handlePrintCashOut(newCashOut)
    });
  };

  const handlePrintCashOut = (co: CashOut) => {
    const m = getPrintLayoutMetrics();
    const amount = Number(co.amount || 0);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Recibo de Salida - ${escapeHtml(ticketConfig?.storeName || 'TIENDA')}</title>
          <style>
            *, *::before, *::after { box-sizing: border-box; }
            html, body { margin: 0 auto; padding: 0; background: #fff; color: #000; }
            body {
              font-family: ${m.fontFamily};
              font-weight: ${m.fontWeight};
              width: 100%;
              max-width: ${m.maxWidth};
              padding: ${m.padding};
              font-size: ${m.fontSize};
              line-height: 1.35;
              overflow-wrap: anywhere;
            }
            .header { text-align: center; border-bottom: 2px dashed #000; padding-bottom: 8px; margin-bottom: 10px; }
            .logo { max-width: ${m.isOffice ? '55mm' : (m.is58 ? '32mm' : '40mm')}; max-height: ${m.isOffice ? '28mm' : '22mm'}; object-fit: contain; margin-bottom: 5px; }
            .title { font-size: ${m.storeNameSize}; font-weight: bold; margin: 4px 0; }
            .subtitle { font-size: ${m.subFontSize}; font-weight: bold; text-transform: uppercase; }
            .content { margin-bottom: 16px; font-size: ${m.fontSize}; }
            .row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; margin: 4px 0; }
            .row span:last-child { flex-shrink: 0; white-space: nowrap; }
            .footer { border-top: 2px dashed #000; padding-top: 8px; margin-top: 16px; text-align: center; font-size: ${m.subFontSize}; }
            .signature { border-top: 1px solid #000; width: ${m.isOffice ? '70mm' : '42mm'}; display: inline-block; padding-top: 4px; margin-top: 28px; }
            .signatures-wrap { text-align: center; margin-top: 20px; break-inside: avoid; page-break-inside: avoid; }
            @media print {
              ${m.pageRule}
              body { margin: 0 auto; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            ${ticketConfig?.showLogo && ticketConfig?.logo ? `<img src="${escapeHtml(ticketConfig.logo)}" class="logo" />` : ''}
            <div class="subtitle">${escapeHtml(ticketConfig?.storeName || 'TIENDA')}</div>
            <div class="title">COMPROBANTE DE SALIDA</div>
            <div>${formatPrintDateTime(co.date)}</div>
          </div>
          <div class="content">
            <div class="row">
              <span>Nº Transacción:</span>
              <span>#${escapeHtml((co.id ?? '').toString().slice(-6))}</span>
            </div>
            <div class="row">
              <span>Cajero:</span>
              <span>${escapeHtml(co.cashier || 'Cajero')}</span>
            </div>
            <div class="row">
              <span>Categoría:</span>
              <span>${escapeHtml(co.category || 'General')}</span>
            </div>
            <div style="margin-top: 10px; font-weight: bold;">Descripción:</div>
            <div style="margin-bottom: 12px; border: 1px solid #ccc; padding: 6px; min-height: 30px;">
              ${escapeHtml(co.description || '')}
            </div>
            <div class="row" style="font-size: ${m.totalsSize}; font-weight: bold; border-top: 1px solid #000; padding-top: 6px;">
              <span>TOTAL:</span>
              <span>$${amount.toFixed(2)}</span>
            </div>
          </div>
          <div class="signatures-wrap">
            <div class="signature">Firma Autorizada</div>
            <div class="signature">Recibido Conforme</div>
          </div>
          <div class="footer">
            SISTEMA DE GESTIÓN Y.G FACTURACIÓN<br>
            ¡Control y Transparencia!
          </div>
        </body>
      </html>
    `;

    printHTML(html);
  };

  const handlePrintTurnTicket = (account: OpenAccount) => {
    if (!account) return;
    
    try {
      const m = getPrintLayoutMetrics();
      const items = Array.isArray(account.items) ? account.items : [];
      const turnTotal = Number(account.total || 0);

      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>Ticket de Turno - #${escapeHtml(account.turnNumber || '0')}</title>
            <style>
              *, *::before, *::after { box-sizing: border-box; }
              html, body { margin: 0 auto; padding: 0; background: #fff; color: #000; }
              body {
                font-family: ${m.fontFamily};
                font-weight: ${m.fontWeight};
                width: 100%;
                max-width: ${m.maxWidth};
                padding: ${m.padding};
                text-align: center;
                font-size: ${m.fontSize};
                line-height: 1.35;
                overflow-wrap: anywhere;
              }
              .header { border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 10px; }
              .logo { max-width: ${m.isOffice ? '55mm' : (m.is58 ? '32mm' : '40mm')}; max-height: ${m.isOffice ? '28mm' : '22mm'}; object-fit: contain; margin-bottom: 5px; }
              .store-name { font-size: ${m.storeNameSize}; font-weight: bold; text-transform: uppercase; }
              .turn-label { font-size: ${m.totalsSize}; font-weight: 900; margin-top: 8px; text-transform: uppercase; }
              .turn-number { font-size: ${m.is58 ? '48px' : '64px'}; font-weight: 900; margin: 8px 0; border: 3px solid #000; display: inline-block; padding: 8px 22px; border-radius: 16px; line-height: 1; }
              .info { font-size: ${m.fontSize}; margin: 10px 0; }
              .items-list { text-align: left; font-size: ${m.fontSize}; margin: 10px 0; border-top: 1px dashed #000; padding-top: 8px; }
              .row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; margin-bottom: 3px; }
              .row span:last-child { flex-shrink: 0; white-space: nowrap; }
              .footer { margin-top: 14px; font-size: ${m.subFontSize}; font-style: italic; }
              @media print {
                ${m.pageRule}
                body { margin: 0 auto; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              }
            </style>
          </head>
          <body>
              <div class="header">
                ${ticketConfig?.showLogo && ticketConfig?.logo ? `<img src="${escapeHtml(ticketConfig.logo)}" class="logo" />` : ''}
                <div class="store-name">${escapeHtml(ticketConfig?.storeName || 'TIENDA')}</div>
              </div>
              
              <div class="turn-label">Su Turno Es:</div>
              <div class="turn-number">${escapeHtml(account.turnNumber || '0')}</div>
              
              <div class="info">
                <strong>Fecha:</strong> ${formatPrintDateTime(account.createdAt)}<br>
                <strong>Cliente:</strong> ${escapeHtml(account.name || 'Cliente')}<br>
                ${account.employeeName ? `<strong>Atendido por:</strong> ${escapeHtml(account.employeeName)}` : ''}
              </div>

              <div class="items-list">
                <div style="font-weight: bold; margin-bottom: 5px; text-transform: uppercase; font-size: ${m.subFontSize}; border-bottom: 1px solid #000; padding-bottom: 2px;">Servicios/Productos:</div>
                ${items.map(item => {
                  const qty = Number(item.quantity || 1);
                  const price = Number(item.price || 0);
                  return `
                    <div class="row">
                      <span>${qty}x ${escapeHtml(item.name || 'Item')}</span>
                      <span>$${(price * qty).toFixed(2)}</span>
                    </div>
                  `;
                }).join('')}
                <div class="row" style="margin-top: 8px; font-weight: bold; font-size: ${m.totalsSize}; border-top: 1px solid #000; padding-top: 4px;">
                  <span>TOTAL ESTIMADO:</span>
                  <span>$${turnTotal.toFixed(2)}</span>
                </div>
              </div>

            <div class="footer">
              Presente este ticket para pagar su servicio.<br>
              ¡Gracias por preferirnos!
            </div>
          </body>
        </html>
      `;

      printHTML(html);
    } catch (error) {
      console.error("Error printing turn ticket:", error);
      showMessage('Error al intentar imprimir el ticket', 'error');
    }
  };

  const handleGenerateTurn = () => {
    if (cart.length === 0) {
      showMessage('Seleccione servicios o productos antes de generar un turno', 'error');
      return;
    }
    setManualTurnEmployeeName('');
    setSelectedTurnEmployeeId(null);
    setTurnEmployeeSearch('');
    setTurnEmployeeAreaFilter('Todos');
    setShowTurnEmployeeDialog(true);
  };

  const handleConfirmGenerateTurn = () => {
    if (isProcessingTurn) return;
    setIsProcessingTurn(true);

    try {
      // Capture current state values into local variables to avoid closure issues
      const currentTurnNumber = Number(nextTurnNumber) || 1;
      const currentCartItems = Array.isArray(cart) ? cart.map(item => ({ ...item })) : [];
      const currentTotalValue = (typeof total === 'number' && !isNaN(total)) ? total : 0;
      const currentCustomerId = selectedCustomerId;
      const currentEmployeeName = (manualTurnEmployeeName || '').trim() || undefined;

      if (currentCartItems.length === 0) {
        showMessage('Seleccione servicios o productos antes de generar un turno', 'error');
        setIsProcessingTurn(false);
        return;
      }

      const foundCustomer = currentCustomerId 
        ? (Array.isArray(customersList) ? customersList : []).find(c => c.id === currentCustomerId)
        : null;
      
      const name = foundCustomer?.name || `Turno #${currentTurnNumber}`;

      const newAccount: OpenAccount = {
        id: Date.now(),
        name: name,
        items: currentCartItems,
        total: currentTotalValue,
        createdAt: new Date().toISOString(),
        customerId: currentCustomerId,
        turnNumber: currentTurnNumber,
        employeeName: currentEmployeeName
      };

      // Perform all state updates IMMEDIATELY to unblock UI
      setOpenAccounts(prev => Array.isArray(prev) ? [...prev, newAccount] : [newAccount]);
      setNextTurnNumber(prev => (Number(prev) || 1) + 1);
      setCart([]);
      setSelectedCustomerId(null);
      setShowTurnEmployeeDialog(false);
      
      // Give immediate feedback
      showMessage(`Turno #${currentTurnNumber} generado exitosamente`, 'success');
      
      // Delay side effects like printing to ensure UI is ready
      setTimeout(() => {
        try {
          handlePrintTurnTicket(newAccount);
        } catch (printErr) {
          console.error("Turn print error:", printErr);
          // Don't show error to user here as the turn was already created successfully
        }
      }, 50);
      
    } catch (error) {
      console.error("Turn generation crash:", error);
      showMessage('Ocurrió un error crítico al procesar el turno', 'error');
    } finally {
      // Always reset processing state
      setTimeout(() => setIsProcessingTurn(false), 500);
    }
  };

  const handlePrintCorteDeCaja = (customCutoff?: { startIso?: string; endIso?: string; cashier?: string; label?: string }) => {
    try {
      const m = getPrintLayoutMetrics();
      const useEndIso = customCutoff?.endIso || (activeCorteRange.mode === 'active' ? new Date().toISOString() : activeCorteRange.endIso);
      const useStartIso = customCutoff?.startIso || activeCorteRange.startIso;
      const useCashier = customCutoff?.cashier || activeCorteRange.cashier;
      const useLabel = customCutoff?.label || activeCorteRange.label;
      const report = computeCorteReportData(useStartIso, useEndIso, useCashier, useLabel, activeCorteRange.baseCash);

      const tInitial = Number(report.initialCash || 0);
      const tCash = Number(report.summary?.cash || 0);
      const tDolares = Number(report.summary?.dolares || 0);
      const tCard = Number(report.summary?.card || 0);
      const tTransfer = Number(report.summary?.transfer || 0);
      const tExpenses = Number(report.summary?.expenses || 0);
      const tExpected = tInitial + tCash + tDolares;
      const tProfit = Number(report.profitMetrics.netProfit || 0);
      const tCollected = Number(report.profitMetrics.collectedSales || 0);
      const tCost = Number(report.profitMetrics.totalCost || 0);

      const txs = Array.isArray(report.transactions) ? report.transactions : [];
      const depts = Array.isArray(report.departmentsSummary) ? report.departmentsSummary : [];
      const emps = Array.isArray(report.employeesSummary) ? report.employeesSummary : [];

      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>Corte de Caja - ${escapeHtml(corteDate || '')}</title>
            <style>
              *, *::before, *::after { box-sizing: border-box; }
              html, body { margin: 0 auto; padding: 0; background: #fff; color: #000; }
              body {
                font-family: ${m.fontFamily};
                font-weight: ${m.fontWeight};
                width: 100%;
                max-width: ${m.maxWidth};
                padding: ${m.padding};
                text-align: left;
                font-size: ${m.fontSize};
                line-height: 1.35;
                overflow-wrap: anywhere;
              }
              .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 10px; }
              .logo { max-width: ${m.isOffice ? '55mm' : (m.is58 ? '32mm' : '40mm')}; max-height: ${m.isOffice ? '28mm' : '22mm'}; object-fit: contain; margin-bottom: 5px; }
              .store-name { font-size: ${m.storeNameSize}; font-weight: bold; text-transform: uppercase; }
              .title { font-size: ${m.totalsSize}; font-weight: 900; margin: 8px 0 4px 0; text-transform: uppercase; text-align: center; }
              .subtitle-badge { text-align: center; font-size: ${m.subFontSize}; font-weight: bold; text-transform: uppercase; border: 1px solid #000; padding: 2px 6px; margin-bottom: 8px; }
              .section-title { font-weight: bold; text-transform: uppercase; border-bottom: 1px solid #000; margin-top: 12px; margin-bottom: 5px; font-size: ${m.fontSize}; padding-bottom: 2px; }
              .row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; margin-bottom: 3px; break-inside: avoid; page-break-inside: avoid; }
              .row span:last-child { flex-shrink: 0; white-space: nowrap; }
              .total-row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; margin-top: 8px; font-weight: bold; font-size: ${m.totalsSize}; border-top: 2px solid #000; padding-top: 5px; break-inside: avoid; page-break-inside: avoid; }
              .total-row span:last-child { flex-shrink: 0; white-space: nowrap; }
              .profit-box { border: 1px solid #000; padding: 5px 6px; margin-top: 8px; break-inside: avoid; page-break-inside: avoid; }
              .footer { margin-top: 20px; font-size: ${m.subFontSize}; text-align: center; opacity: 0.8; }
              .signatures { margin-top: 28px; display: flex; justify-content: space-between; gap: 8px; font-size: ${m.subFontSize}; break-inside: avoid; page-break-inside: avoid; }
              .signature-line { border-top: 1px solid #000; width: 46%; text-align: center; padding-top: 4px; margin-top: 24px; }
              @media print {
                ${m.pageRule}
                body { margin: 0 auto; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              }
            </style>
          </head>
          <body>
              <div class="header">
                ${ticketConfig?.showLogo && ticketConfig?.logo ? `<img src="${escapeHtml(ticketConfig.logo)}" class="logo" />` : ''}
                <div class="store-name">${escapeHtml(ticketConfig?.storeName || 'TIENDA')}</div>
                ${ticketConfig?.address ? `<div style="font-size: ${m.subFontSize};">${escapeHtml(ticketConfig.address)}</div>` : ''}
                <div style="font-size: ${m.subFontSize};">${ticketConfig?.phone ? `Tel: ${escapeHtml(ticketConfig.phone)}` : ''} ${ticketConfig?.rnc ? `| ${escapeHtml(taxIdLabel)}: ${escapeHtml(ticketConfig.rnc)}` : ''}</div>
              </div>
              
              <div class="title">REPORTE DE CORTE DE CAJA</div>
              <div class="subtitle-badge">${escapeHtml(report.label)} (${report.validSalesCount} Ventas)</div>
              
              <div style="margin-bottom: 10px; font-size: ${m.subFontSize}; line-height: 1.45;">
                <strong>Cajero / Turno:</strong> ${escapeHtml(report.cashier)}<br>
                <strong>Inicio de Turno:</strong> ${escapeHtml(formatShiftDateTime(report.startIso))}<br>
                <strong>Hora de Corte:</strong> ${escapeHtml(formatShiftDateTime(report.endIso))}<br>
              </div>
              
              <div class="section-title">Resumen de Caja</div>
              <div class="row">
                <span>Fondo Inicial (Base):</span>
                <span>$${tInitial.toFixed(2)}</span>
              </div>
              <div class="row">
                <span>Efectivo Neto (Ingresos - Salidas):</span>
                <span>$${tCash.toFixed(2)}</span>
              </div>
              <div class="row">
                <span>Ventas Dólares (USD):</span>
                <span>$${tDolares.toFixed(2)}</span>
              </div>
              <div class="row">
                <span>Bancos/Tarjetas:</span>
                <span>$${(tCard + tTransfer).toFixed(2)}</span>
              </div>
              <div class="row" style="color: #b91c1c;">
                <span>Egresos / Gastos:</span>
                <span>-$${tExpenses.toFixed(2)}</span>
              </div>
              
              <div class="total-row">
                <span>BALANCE ESPERADO:</span>
                <span>$${tExpected.toFixed(2)}</span>
              </div>

              <div class="profit-box">
                <div style="font-weight: bold; text-transform: uppercase; font-size: ${m.subFontSize}; border-bottom: 1px dashed #000; padding-bottom: 2px; margin-bottom: 4px;">Ganancia Real del Turno</div>
                <div class="row" style="font-size: ${m.subFontSize};">
                  <span>Total Vendido:</span>
                  <span>$${tCollected.toFixed(2)}</span>
                </div>
                <div class="row" style="font-size: ${m.subFontSize};">
                  <span>Costo Productos:</span>
                  <span>-$${tCost.toFixed(2)}</span>
                </div>
                <div class="row" style="font-weight: bold; font-size: ${m.fontSize}; margin-top: 3px; border-top: 1px solid #000; padding-top: 3px;">
                  <span>BENEFICIO NETO:</span>
                  <span>$${tProfit.toFixed(2)}</span>
                </div>
              </div>

              ${depts.length > 0 ? `
              <div class="section-title">Ventas por Departamento</div>
              ${depts.map((dept: any) => `
                <div class="row" style="font-size: ${m.subFontSize}; padding: 2px 0; border-bottom: 1px dashed #ddd;">
                  <span><strong>${escapeHtml(dept.name)}</strong> (${Number(dept.totalQty || 0)} unds)</span>
                  <span>$${Number(dept.totalSales || 0).toFixed(2)}</span>
                </div>
              `).join('')}
              ` : ''}

              ${emps.length > 0 ? `
              <div class="section-title">Servicios por Personal (Turnos)</div>
              ${emps.map((emp: any) => `
                <div style="font-size: ${m.subFontSize}; padding: 4px 0; border-bottom: 1px dashed #ddd; break-inside: avoid; page-break-inside: avoid;">
                  <div class="row">
                    <span><strong>${escapeHtml(emp.name)}</strong></span>
                    <span><strong>${Number(emp.totalTurns || 0)} ${emp.totalTurns === 1 ? 'Turno' : 'Turnos'}</strong></span>
                  </div>
                  <div style="font-size: 9px; color: #444; padding-left: 4px; margin-top: 1px;">
                    Detalle: ${(Array.isArray(emp.items) ? emp.items : []).map((it: any) => `${escapeHtml(it.name)} (${Number(it.qty || 0)})`).join(', ')}
                  </div>
                  <div class="row" style="font-size: 9px; color: #111; padding-left: 4px; margin-top: 1px;">
                    <span>Monto Recaudado:</span>
                    <span>$${Number(emp.totalSales || 0).toFixed(2)}</span>
                  </div>
                </div>
              `).join('')}
              ` : ''}

              ${txs.length > 0 ? `
              <div class="section-title">Movimientos del Rango (${txs.length})</div>
              ${txs.slice(0, 60).map((tx: any) => {
                const txDate = tx.date ? new Date(tx.date) : new Date();
                const timeStr = !isNaN(txDate.getTime())
                  ? txDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : '';
                const txType = escapeHtml(tx.type || 'Movimiento');
                const txCust = escapeHtml(tx.customer || 'General');
                const amtSymbol = tx.isExpense ? '-' : '';
                return `
                  <div class="row" style="font-size: ${m.subFontSize}; border-bottom: 1px dashed #ddd; padding: 2px 0;">
                    <span style="font-family: monospace;">[${timeStr}] ${txType} (${txCust})</span>
                    <span>${amtSymbol}$${Number(tx.amount || 0).toFixed(2)}</span>
                  </div>
                `;
              }).join('')}
              ` : ''}

              <div class="signatures">
                <div class="signature-line">Firma Cajero</div>
                <div class="signature-line">Firma Supervisor</div>
              </div>

              <div class="footer">
                YG Facturación - Corte exacto (${escapeHtml(formatShiftTimeOnly(report.startIso))} - ${escapeHtml(formatShiftTimeOnly(report.endIso))}).<br>
                ¡Buen Trabajo!
              </div>
          </body>
        </html>
      `;

      printHTML(html);
    } catch (err) {
      console.error("Critical printing cashier closure error:", err);
      showMessage('No se pudo abrir la ventana de impresión para el corte', 'error');
    }
  };

  const handleExportCortePDF = (customCutoff?: { startIso?: string; endIso?: string; cashier?: string; label?: string }) => {
    try {
      const useEndIso = customCutoff?.endIso || (activeCorteRange.mode === 'active' ? new Date().toISOString() : activeCorteRange.endIso);
      const useStartIso = customCutoff?.startIso || activeCorteRange.startIso;
      const useCashier = customCutoff?.cashier || activeCorteRange.cashier;
      const useLabel = customCutoff?.label || activeCorteRange.label;
      const report = computeCorteReportData(useStartIso, useEndIso, useCashier, useLabel, activeCorteRange.baseCash);

      const doc = new jsPDF({
        unit: 'mm',
        format: 'a4',
        orientation: 'portrait'
      });

      const storeName = (ticketConfig?.storeName || 'Y.G Facturación').trim();
      const address = ticketConfig?.address || '';
      const phone = ticketConfig?.phone || '';
      const rnc = ticketConfig?.rnc || '';
      const hasLogo = ticketConfig?.showLogo && ticketConfig?.logo;

      let y = 15;

      // Top color strip
      doc.setFillColor(234, 179, 8); // Amber-500
      doc.rect(0, 0, 210, 6, 'F');

      // Header section
      let logoBottomY = 15;
      if (hasLogo) {
        try {
          const imgData = ticketConfig.logo;
          const format = imgData.includes('data:image/png') ? 'PNG' : 'JPEG';
          doc.addImage(imgData, format, 15, 10, 45, 18);
          logoBottomY = 30;
        } catch (e) {
          logoBottomY = 15;
        }
      }

      let detailsY = hasLogo ? logoBottomY + 2 : 15;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(30, 30, 30);
      doc.text(storeName.toUpperCase(), 15, detailsY);
      detailsY += 4.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);

      if (address) {
        doc.text(address, 15, detailsY);
        detailsY += 3.8;
      }
      if (phone || rnc) {
        doc.text(`Tel: ${phone || 'N/A'} ${rnc ? `| ${taxIdLabel}: ${rnc}` : ''}`, 15, detailsY);
        detailsY += 3.8;
      }

      // Right Header Box (Corte Meta with Exact Shift Range)
      doc.setFillColor(254, 243, 199); // Amber-100
      doc.roundedRect(114, 10, 81, 30, 3, 3, 'F');
      doc.setDrawColor(245, 158, 11); // Amber-500
      doc.roundedRect(114, 10, 81, 30, 3, 3, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(180, 83, 9); // Amber-700
      doc.text(`CORTE DE CAJA - ${report.label.toUpperCase()}`, 118, 16);

      doc.setFontSize(7.2);
      doc.setTextColor(60, 60, 60);
      doc.setFont('helvetica', 'normal');
      doc.text(`Cajero: ${(report.cashier || 'Administrador').slice(0, 32)}`, 118, 21.5);
      doc.text(`Inicio: ${formatShiftDateTime(report.startIso)}`, 118, 26.5);
      doc.text(`Corte:  ${formatShiftDateTime(report.endIso)}`, 118, 31.5);
      doc.text(`Ventas en rango: ${report.validSalesCount} factura(s)`, 118, 36.5);

      y = Math.max(45, detailsY + 5);

      // Financial Summary Values
      const tInitial = Number(report.initialCash || 0);
      const tCash = Number(report.summary?.cash || 0);
      const tDolares = Number(report.summary?.dolares || 0);
      const tCard = Number(report.summary?.card || 0);
      const tTransfer = Number(report.summary?.transfer || 0);
      const tExpenses = Number(report.summary?.expenses || 0);
      const tExpected = tInitial + tCash + tDolares;
      const tDiff = countedCash - (tInitial + tCash);
      const tProfit = Number(report.profitMetrics.netProfit || 0);
      const tCollected = Number(report.profitMetrics.collectedSales || 0);
      const tCost = Number(report.profitMetrics.totalCost || 0);

      // Section 1: Resumen Financiero
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 30, 30);
      doc.text('1. RESUMEN FINANCIERO DE CAJA Y GANANCIA REAL DEL TURNO', 15, y);
      y += 4;

      const boxW = 42;
      const boxH = 15;
      const boxGap = 4;
      
      // Box 1: Fondo Inicial
      doc.setFillColor(245, 245, 245);
      doc.roundedRect(15, y, boxW, boxH, 2, 2, 'F');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 100, 100);
      doc.setFont('helvetica', 'bold');
      doc.text('FONDO INICIAL', 18, y + 4.5);
      doc.setFontSize(10);
      doc.setTextColor(30, 30, 30);
      doc.text(`$${tInitial.toFixed(2)}`, 18, y + 11);

      // Box 2: Efectivo Neto
      doc.setFillColor(240, 253, 244);
      doc.roundedRect(15 + (boxW + boxGap), y, boxW, boxH, 2, 2, 'F');
      doc.setFontSize(6.5);
      doc.setTextColor(22, 101, 52);
      doc.text('EFECTIVO NETO', 15 + (boxW + boxGap) + 3, y + 4.5);
      doc.setFontSize(10);
      doc.text(`$${tCash.toFixed(2)}`, 15 + (boxW + boxGap) + 3, y + 11);

      // Box 3: Bancos / Tarjetas
      doc.setFillColor(239, 246, 255);
      doc.roundedRect(15 + (boxW + boxGap) * 2, y, boxW, boxH, 2, 2, 'F');
      doc.setFontSize(6.5);
      doc.setTextColor(29, 78, 216);
      doc.text('BANCOS / TARJETAS', 15 + (boxW + boxGap) * 2 + 3, y + 4.5);
      doc.setFontSize(10);
      doc.text(`$${(tCard + tTransfer).toFixed(2)}`, 15 + (boxW + boxGap) * 2 + 3, y + 11);

      // Box 4: Balance Esperado
      doc.setFillColor(254, 243, 199);
      doc.roundedRect(15 + (boxW + boxGap) * 3, y, boxW, boxH, 2, 2, 'F');
      doc.setFontSize(6.5);
      doc.setTextColor(180, 83, 9);
      doc.text('BALANCE ESPERADO', 15 + (boxW + boxGap) * 3 + 3, y + 4.5);
      doc.setFontSize(10);
      doc.setTextColor(185, 28, 28);
      doc.text(`$${tExpected.toFixed(2)}`, 15 + (boxW + boxGap) * 3 + 3, y + 11);

      y += boxH + 4;

      // Sub-row metrics + Exact Profit Breakdown
      doc.setFillColor(250, 250, 250);
      doc.roundedRect(15, y, 180, 19, 2, 2, 'F');
      doc.setDrawColor(230, 230, 230);
      doc.roundedRect(15, y, 180, 19, 2, 2, 'S');

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      doc.text(`Ventas USD: $${tDolares.toFixed(2)}`, 18, y + 5);
      doc.text(`Total Egresos: -$${tExpenses.toFixed(2)}`, 62, y + 5);
      doc.text(`Efectivo Contado: $${countedCash.toFixed(2)}`, 114, y + 5);

      doc.text(`Facturado Turno: $${tCollected.toFixed(2)}`, 18, y + 10.5);
      doc.text(`Costo Mercancía: -$${tCost.toFixed(2)}`, 62, y + 10.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(22, 101, 52);
      doc.text(`Ganancia Real Turno: $${tProfit.toFixed(2)}`, 114, y + 10.5);
      
      if (tDiff === 0) {
        doc.setTextColor(37, 99, 235);
        doc.text(`Diferencia Arqueo: $0.00 (Cuadre Exacto)`, 18, y + 16);
      } else if (tDiff > 0) {
        doc.setTextColor(22, 163, 74);
        doc.text(`Diferencia Arqueo: +$${tDiff.toFixed(2)} (Sobrante)`, 18, y + 16);
      } else {
        doc.setTextColor(220, 38, 38);
        doc.text(`Diferencia Arqueo: -$${Math.abs(tDiff).toFixed(2)} (Faltante)`, 18, y + 16);
      }

      y += 23;

      // 2-Column Section: Desglose Denominaciones (Left) + Ventas por Departamento (Right)
      const start2ColY = y;
      
      // Left: Arqueo / Denominaciones
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(30, 30, 30);
      doc.text('2. DESGLOSE DE EFECTIVO (ARQUEO)', 15, y);
      y += 3.5;

      const denoms = [
        { val: 2000, label: 'RD$ 2,000' },
        { val: 1000, label: 'RD$ 1,000' },
        { val: 500, label: 'RD$ 500' },
        { val: 200, label: 'RD$ 200' },
        { val: 100, label: 'RD$ 100' },
        { val: 50, label: 'RD$ 50' },
        { val: 25, label: 'RD$ 25 (M)' },
        { val: 10, label: 'RD$ 10 (M)' },
        { val: 5, label: 'RD$ 5 (M)' },
        { val: 1, label: 'RD$ 1 (M)' },
      ];

      doc.setFillColor(243, 244, 246);
      doc.rect(15, y, 85, 4.5, 'F');
      doc.setFontSize(7);
      doc.setTextColor(80, 80, 80);
      doc.text('Denominación', 17, y + 3.2);
      doc.text('Cant.', 55, y + 3.2);
      doc.text('Subtotal', 78, y + 3.2);
      y += 5;

      denoms.forEach((den) => {
        const count = cashDenominations[den.val.toString()] || 0;
        const sub = count * den.val;
        doc.setFont('helvetica', count > 0 ? 'bold' : 'normal');
        doc.setFontSize(7);
        doc.setTextColor(count > 0 ? 20 : 120, count > 0 ? 20 : 120, count > 0 ? 20 : 120);
        doc.text(den.label, 17, y + 3);
        doc.text(count.toString(), 58, y + 3);
        doc.text(`$${sub.toLocaleString()}`, 78, y + 3);
        
        doc.setDrawColor(245, 245, 245);
        doc.line(15, y + 4.2, 100, y + 4.2);
        y += 4.2;
      });

      doc.setFillColor(243, 244, 246);
      doc.rect(15, y, 85, 5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(30, 30, 30);
      doc.text('TOTAL CONTADO:', 17, y + 3.5);
      doc.text(`$${countedCash.toFixed(2)}`, 76, y + 3.5);

      const leftColEndY = y + 7;

      // Right Column: Ventas por Departamento
      let rightY = start2ColY;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(30, 30, 30);
      doc.text('3. VENTAS POR DEPARTAMENTO', 110, rightY);
      rightY += 3.5;

      doc.setFillColor(243, 244, 246);
      doc.rect(110, rightY, 85, 4.5, 'F');
      doc.setFontSize(7);
      doc.setTextColor(80, 80, 80);
      doc.text('Departamento', 112, rightY + 3.2);
      doc.text('Unds', 152, rightY + 3.2);
      doc.text('Total', 176, rightY + 3.2);
      rightY += 5;

      const depts = report.departmentsSummary;
      const emps = report.employeesSummary;

      if (depts.length === 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(140, 140, 140);
        doc.text('Sin ventas por departamento registradas.', 112, rightY + 3.5);
        rightY += 7;
      } else {
        depts.forEach((dept: any) => {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7);
          doc.setTextColor(40, 40, 40);
          const truncatedName = dept.name.length > 20 ? dept.name.slice(0, 18) + '...' : dept.name;
          doc.text(truncatedName, 112, rightY + 3);
          doc.setFont('helvetica', 'normal');
          doc.text(`${dept.totalQty}`, 154, rightY + 3);
          doc.text(`$${Number(dept.totalSales || 0).toFixed(2)}`, 174, rightY + 3);

          doc.setDrawColor(245, 245, 245);
          doc.line(110, rightY + 4.2, 195, rightY + 4.2);
          rightY += 4.2;
        });
      }

      // Services / Turnos por Personal (if any)
      if (emps.length > 0) {
        rightY += 3;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(30, 30, 30);
        doc.text('4. SERVICIOS / TURNOS PERSONAL', 110, rightY);
        rightY += 3.5;

        doc.setFillColor(243, 244, 246);
        doc.rect(110, rightY, 85, 4.5, 'F');
        doc.setFontSize(7);
        doc.setTextColor(80, 80, 80);
        doc.text('Personal', 112, rightY + 3.2);
        doc.text('Turnos', 152, rightY + 3.2);
        doc.text('Monto', 176, rightY + 3.2);
        rightY += 5;

        emps.forEach((emp: any) => {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7);
          doc.setTextColor(40, 40, 40);
          const empName = emp.name.length > 20 ? emp.name.slice(0, 18) + '...' : emp.name;
          doc.text(empName, 112, rightY + 3);
          doc.setFont('helvetica', 'normal');
          doc.text(`${emp.totalTurns}`, 155, rightY + 3);
          doc.text(`$${Number(emp.totalSales || 0).toFixed(2)}`, 174, rightY + 3);

          doc.setDrawColor(245, 245, 245);
          doc.line(110, rightY + 4.2, 195, rightY + 4.2);
          rightY += 4.2;
        });
      }

      y = Math.max(leftColEndY, rightY) + 3;

      // Movimientos del Turno (Table)
      const txs = Array.isArray(report.transactions) ? report.transactions : [];
      if (y > 230) {
        doc.addPage();
        y = 15;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(30, 30, 30);
      doc.text(`5. MOVIMIENTOS DEL RANGO (${formatShiftTimeOnly(report.startIso)} - ${formatShiftTimeOnly(report.endIso)} | ${txs.length} Reg.)`, 15, y);
      y += 3.5;

      doc.setFillColor(243, 244, 246);
      doc.rect(15, y, 180, 5, 'F');
      doc.setFontSize(7);
      doc.setTextColor(80, 80, 80);
      doc.text('Hora', 17, y + 3.5);
      doc.text('Tipo / Concepto', 35, y + 3.5);
      doc.text('Cliente / Detalle', 85, y + 3.5);
      doc.text('Método', 140, y + 3.5);
      doc.text('Monto', 178, y + 3.5);
      y += 5.5;

      if (txs.length === 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(140, 140, 140);
        doc.text('No hay movimientos registrados en este rango horario.', 17, y + 3.5);
        y += 7;
      } else {
        txs.forEach((tx: any) => {
          if (y > 275) {
            doc.addPage();
            y = 15;
            doc.setFillColor(243, 244, 246);
            doc.rect(15, y, 180, 5, 'F');
            doc.setFontSize(7);
            doc.setTextColor(80, 80, 80);
            doc.text('Hora', 17, y + 3.5);
            doc.text('Tipo / Concepto', 35, y + 3.5);
            doc.text('Cliente / Detalle', 85, y + 3.5);
            doc.text('Método', 140, y + 3.5);
            doc.text('Monto', 178, y + 3.5);
            y += 5.5;
          }

          const txDate = tx.date ? new Date(tx.date) : new Date();
          const timeStr = !isNaN(txDate.getTime()) 
            ? txDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
            : '';
          const txType = (tx.type || 'Movimiento').slice(0, 26);
          const txCust = (tx.customer || tx.note || 'General').slice(0, 30);
          const txMethod = (tx.method || 'Efectivo').toUpperCase();
          const amtStr = `${tx.isExpense ? '-' : ''}$${Number(tx.amount || 0).toFixed(2)}`;

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.8);
          doc.setTextColor(tx.isExpense ? 220 : 40, tx.isExpense ? 38 : 40, tx.isExpense ? 38 : 40);
          
          doc.text(timeStr, 17, y + 3);
          doc.text(txType, 35, y + 3);
          doc.text(txCust, 85, y + 3);
          doc.text(txMethod, 140, y + 3);
          doc.text(amtStr, 178, y + 3);

          doc.setDrawColor(245, 245, 245);
          doc.line(15, y + 4.2, 195, y + 4.2);
          y += 4.2;
        });
      }

      // Signatures & Footer
      if (y > 255) {
        doc.addPage();
        y = 20;
      } else {
        y += 6;
      }

      doc.setDrawColor(150, 150, 150);
      doc.line(25, y + 14, 85, y + 14);
      doc.line(125, y + 14, 185, y + 14);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(80, 80, 80);
      doc.text('Firma Cajero / Responsable', 32, y + 18);
      doc.text('Firma Supervisor / Gerente', 133, y + 18);

      y += 22;
      doc.setFontSize(6.5);
      doc.setTextColor(150, 150, 150);
      doc.text(`Corte generado por Y.G Facturación | Rango: ${formatShiftDateTime(report.startIso)} - ${formatShiftDateTime(report.endIso)}`, 105, y, { align: 'center' });

      const safeDateStr = (corteDate || getLocalDateString()).replace(/[^0-9-]/g, '_');
      const safeStart = formatShiftTimeOnly(report.startIso).replace(/[^0-9a-zA-Z]/g, '');
      const safeEnd = formatShiftTimeOnly(report.endIso).replace(/[^0-9a-zA-Z]/g, '');
      doc.save(`Corte_Caja_${safeDateStr}_${safeStart}_a_${safeEnd}.pdf`);
      showMessage('Corte de caja exportado a PDF exitosamente', 'success');
    } catch (err) {
      console.error("Error exporting Corte PDF:", err);
      showMessage('Error al generar el archivo PDF del corte', 'error');
    }
  };

  const handleExportCorteExcel = () => {
    try {
      const report = activeCorteReport;
      const tInitial = Number(report.initialCash || 0);
      const tCash = Number(report.summary?.cash || 0);
      const tDolares = Number(report.summary?.dolares || 0);
      const tCard = Number(report.summary?.card || 0);
      const tTransfer = Number(report.summary?.transfer || 0);
      const tExpenses = Number(report.summary?.expenses || 0);
      const tExpected = tInitial + tCash + tDolares;
      const tDiff = countedCash - (tInitial + tCash);
      const tProfit = Number(report.profitMetrics.netProfit || 0);

      const txs = Array.isArray(report.transactions) ? report.transactions : [];
      const depts = Array.isArray(report.departmentsSummary) ? report.departmentsSummary : [];
      const emps = Array.isArray(report.employeesSummary) ? report.employeesSummary : [];

      const workbook = XLSX.utils.book_new();

      // Sheet 1: Resumen General
      const summaryData: any[] = [
        [`REPORTE DE CORTE DE CAJA - ${report.label.toUpperCase()}`],
        ['Tienda / Negocio:', ticketConfig?.storeName || 'Y.G Facturación'],
        ['Dirección:', ticketConfig?.address || 'N/A'],
        [`Teléfono / ${taxIdLabel}:`, `${ticketConfig?.phone || 'N/A'} | ${taxIdLabel}: ${ticketConfig?.rnc || 'N/A'}`],
        ['Inicio de Turno:', formatShiftDateTime(report.startIso)],
        ['Hora de Corte:', formatShiftDateTime(report.endIso)],
        ['Cajero / Responsable:', report.cashier || 'Administrador'],
        [],
        ['1. BALANCE Y RESUMEN FINANCIERO'],
        ['Concepto', 'Monto ($)'],
        ['Fondo Inicial (Base en Caja)', tInitial],
        ['Ventas en Efectivo Neto', tCash],
        ['Ventas en Dólares (USD)', tDolares],
        ['Ventas con Tarjetas', tCard],
        ['Ventas por Transferencia Bancaria', tTransfer],
        ['Total Bancos / No Físico', tCard + tTransfer],
        ['Total Egresos / Gastos Registrados', -tExpenses],
        ['Balance Esperado en Caja (Efectivo + Dólares + Base)', tExpected],
        ['Total Efectivo Contado (Arqueo)', countedCash],
        ['Diferencia de Caja', tDiff],
        ['Estado del Cuadre', tDiff === 0 ? 'CUADRADO EXACTO' : tDiff > 0 ? 'SOBRANTE' : 'FALTANTE'],
        ['Facturado en el Turno', report.profitMetrics.collectedSales],
        ['Costo de Productos Vendidos', report.profitMetrics.totalCost],
        ['Beneficio Neto Real del Turno', tProfit],
        [],
        ['2. DESGLOSE DE EFECTIVO (ARQUEO)'],
        ['Denominación', 'Cantidad', 'Subtotal ($)'],
        ...[
          { val: 2000, label: 'RD$ 2,000' },
          { val: 1000, label: 'RD$ 1,000' },
          { val: 500, label: 'RD$ 500' },
          { val: 200, label: 'RD$ 200' },
          { val: 100, label: 'RD$ 100' },
          { val: 50, label: 'RD$ 50' },
          { val: 25, label: 'RD$ 25 (M)' },
          { val: 10, label: 'RD$ 10 (M)' },
          { val: 5, label: 'RD$ 5 (M)' },
          { val: 1, label: 'RD$ 1 (M)' },
        ].map(den => {
          const count = cashDenominations[den.val.toString()] || 0;
          return [den.label, count, count * den.val];
        }),
        ['TOTAL ARQUEO CONTADO', '', countedCash],
        [],
        ['3. VENTAS POR DEPARTAMENTO / CATEGORÍA'],
        ['Departamento', 'Unidades Vendidas', 'Total Vendido ($)', '% del Total'],
        ...(depts.length > 0 ? depts.map((dept: any) => {
          const totalSalesAll = depts.reduce((acc: number, d: any) => acc + d.totalSales, 0);
          const pct = totalSalesAll > 0 ? ((dept.totalSales / totalSalesAll) * 100).toFixed(1) + '%' : '0%';
          return [dept.name, dept.totalQty, dept.totalSales, pct];
        }) : [['Sin ventas registradas en departamentos', 0, 0, '0%']]),
        [],
        ['4. SERVICIOS POR PERSONAL DE TRABAJO (TURNOS)'],
        ['Personal', 'Área', 'Turnos / Servicios', 'Total Recaudado ($)', 'Detalle de Servicios'],
        ...(emps.length > 0 ? emps.map((emp: any) => {
          const foundEmpInfo = (employeesList || []).find((e: any) => e.name.toLowerCase().trim() === emp.name.toLowerCase().trim());
          const itemsStr = emp.items.map((it: any) => `${it.name} (x${it.qty})`).join(', ');
          return [emp.name, foundEmpInfo?.area || 'General', emp.totalTurns, emp.totalSales, itemsStr];
        }) : [['Sin servicios de personal registrados', '', 0, 0, '']])
      ];

      const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
      wsSummary['!cols'] = [
        { wch: 38 },
        { wch: 24 },
        { wch: 20 },
        { wch: 15 },
        { wch: 40 }
      ];
      XLSX.utils.book_append_sheet(workbook, wsSummary, "Resumen Corte");

      // Sheet 2: Movimientos del Rango
      const movementsData: any[] = [
        ['Hora', 'Tipo / Concepto', 'Detalle / Nota', 'Cliente', 'Método de Pago', 'Info Banco / Ref', 'Tipo Movimiento', 'Monto ($)']
      ];

      txs.forEach((tx: any) => {
        const txDate = tx.date ? new Date(tx.date) : new Date();
        const timeStr = !isNaN(txDate.getTime()) 
          ? txDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) 
          : '';
        const refStr = tx.transferInfo ? `${tx.transferInfo.bank || ''} - ${tx.transferInfo.reference || ''}` : (tx.cardInfo ? `Ref: ${tx.cardInfo.reference || ''}` : '');
        movementsData.push([
          timeStr,
          tx.type || 'Movimiento',
          tx.note || '',
          tx.customer || 'General',
          tx.method || 'Efectivo',
          refStr,
          tx.isExpense ? 'EGRESO' : 'INGRESO',
          tx.isExpense ? -Number(tx.amount || 0) : Number(tx.amount || 0)
        ]);
      });

      const wsMovements = XLSX.utils.aoa_to_sheet(movementsData);
      wsMovements['!cols'] = [
        { wch: 12 },
        { wch: 25 },
        { wch: 30 },
        { wch: 25 },
        { wch: 16 },
        { wch: 25 },
        { wch: 15 },
        { wch: 15 }
      ];
      XLSX.utils.book_append_sheet(workbook, wsMovements, "Movimientos del Turno");

      const safeDateStr = (corteDate || getLocalDateString()).replace(/[^0-9-]/g, '_');
      XLSX.writeFile(workbook, `Corte_De_Caja_${safeDateStr}.xlsx`);
      showMessage('Corte de caja exportado a Excel exitosamente', 'success');
    } catch (err) {
      console.error("Error exporting Corte Excel:", err);
      showMessage('Error al generar el archivo Excel del corte', 'error');
    }
  };

  const handleOpenFinishShiftModal = () => {
    const todayStr = getLocalDateString();
    const cutoffNow = new Date().toISOString();
    setCorteDate(todayStr);
    setSelectedShiftFilter('active');
    setFinishShiftCutoffTime(cutoffNow);
    setCorteLiveNow(cutoffNow);
    setSwitchCashierAfterFinish(true);
    setShowFinishShiftModal(true);
  };

  const handleConfirmFinishShift = () => {
    const cutoffEnd = finishShiftCutoffTime || new Date().toISOString();
    const cashierName = currentUser?.name || currentUser?.username || 'Cajero';
    const snapshot = computeCorteReportData(activeShiftStart, cutoffEnd, cashierName, 'Turno Cerrado', initialCash);

    const newClosedShift: ClosedShift = {
      id: Date.now(),
      startTime: activeShiftStart,
      endTime: cutoffEnd,
      dateStr: getLocalDateString(new Date(cutoffEnd)),
      cashier: cashierName,
      initialCash: Number(initialCash || 0),
      cashSales: Number(snapshot.summary.cash || 0),
      cardSales: Number(snapshot.summary.card || 0),
      transferSales: Number(snapshot.summary.transfer || 0),
      dolaresSales: Number(snapshot.summary.dolares || 0),
      expenses: Number(snapshot.summary.expenses || 0),
      expectedCash: Number(initialCash || 0) + Number(snapshot.summary.cash || 0) + Number(snapshot.summary.dolares || 0),
      countedCash: Number(countedCash || 0),
      grossSales: Number(snapshot.profitMetrics.collectedSales || 0),
      totalCost: Number(snapshot.profitMetrics.totalCost || 0),
      netProfit: Number(snapshot.profitMetrics.netProfit || 0),
      transactionsCount: snapshot.transactions.length
    };

    setClosedShifts(prev => [newClosedShift, ...prev]);
    handleAutoBackup();

    // Reiniciar cuenta de caja para el nuevo turno / nuevo cajero
    const nextStartIso = new Date(Math.max(Date.now(), new Date(cutoffEnd).getTime() + 1)).toISOString();
    setActiveShiftStart(nextStartIso);
    setInitialCash(0);
    setCashDenominations({
      '2000': 0, '1000': 0, '500': 0, '200': 0, '100': 0, '50': 0, '25': 0, '10': 0, '5': 0, '1': 0
    });
    setCorteDate(getLocalDateString(new Date(nextStartIso)));
    setSelectedShiftFilter('active');
    setCorteLiveNow(nextStartIso);
    setShowFinishShiftModal(false);
    setFinishShiftCutoffTime(null);

    if (switchCashierAfterFinish) {
      setSkipAutoLoginOnce(true);
      setSelectedUserForLogin(null);
      setLoginPin('');
      setCurrentUser(null);
      setShowLogin(true);
      setCurrentView('ventas');
      showMessage('Turno finalizado y cuenta reiniciada. Seleccione el nuevo cajero.', 'success');
    } else {
      setCurrentView('ventas');
      showMessage('Turno finalizado. Nuevo turno iniciado en $0.00.', 'success');
    }
  };

  const handleResetTurnCounter = () => {
    setConfirmDialog({
      text: '¿Deseas reiniciar el contador de turnos al #1?',
      onConfirm: () => {
        setNextTurnNumber(1);
        showMessage('Contador de turnos reiniciado al #1', 'success');
      }
    });
  };

  const promptPreReceiptNote = (account: OpenAccount) => {
    setPreCuentaAccountToPrint(account);
    setPreCuentaNote('');
    setPreCuentaPrinterSize((ticketConfig?.printSize as any) || '80mm');
    setShowPreCuentaNoteDialog(true);
  };

  const handlePrintPreReceipt = (account: OpenAccount, note?: string, selectedSize?: '80mm' | '58mm' | 'office') => {
    const m = getPrintLayoutMetrics(selectedSize);
    const items = Array.isArray(account.items) ? account.items : [];
    const subtotal = items.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 0)), 0);
    const accountTotal = Number(account.total ?? subtotal);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Pre-Cuenta - ${escapeHtml(account.name)}</title>
          <style>
            *, *::before, *::after { box-sizing: border-box; }
            html, body { margin: 0 auto; padding: 0; background: #fff; color: #000; }
            body {
              font-family: ${m.fontFamily};
              font-weight: ${m.fontWeight};
              width: 100%;
              max-width: ${m.maxWidth};
              padding: ${m.padding};
              font-size: ${m.fontSize};
              line-height: 1.35;
              overflow-wrap: anywhere;
            }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 10px; }
            .logo { max-width: ${m.isOffice ? '55mm' : (m.is58 ? '32mm' : '40mm')}; max-height: ${m.isOffice ? '28mm' : '22mm'}; object-fit: contain; margin-bottom: 6px; }
            .store-name { font-size: ${m.storeNameSize}; font-weight: bold; text-transform: uppercase; }
            .pre-bill-badge {
              background: #000;
              color: #fff;
              display: inline-block;
              padding: 4px 10px;
              font-weight: 900;
              margin-top: 8px;
              font-size: ${m.subFontSize};
            }
            .info { font-size: ${m.fontSize}; margin: 10px 0; }
            .items { font-size: ${m.fontSize}; width: 100%; border-collapse: collapse; margin: 10px 0; }
            .items th { text-align: left; border-bottom: 1px solid #000; padding: 4px 2px; font-size: ${m.subFontSize}; }
            .items td { padding: 4px 2px; border-bottom: 1px solid #ddd; vertical-align: top; }
            .row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; margin: 3px 0; }
            .row span:last-child { flex-shrink: 0; white-space: nowrap; }
            .total-row { font-weight: bold; font-size: ${m.totalsSize}; border-top: 2px solid #000; margin-top: 8px; padding-top: 5px; }
            .total-section { break-inside: avoid; page-break-inside: avoid; }
            .disclaimer { text-align: center; font-size: ${m.subFontSize}; margin-top: 14px; font-style: italic; border: 1px dashed #000; padding: 8px; break-inside: avoid; page-break-inside: avoid; }
            tr { break-inside: avoid; page-break-inside: avoid; }
            @media print {
              ${m.pageRule}
              body { margin: 0 auto; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            ${ticketConfig?.showLogo && ticketConfig?.logo ? `<img src="${escapeHtml(ticketConfig.logo)}" class="logo" />` : ''}
            <div class="store-name">${escapeHtml(ticketConfig?.storeName || 'TIENDA')}</div>
            <div class="pre-bill-badge">COPIA PARA EL CLIENTE - PRE-CUENTA</div>
          </div>

          <div class="info">
            <div class="row"><span>MESA/PEDIDO:</span> <span>${escapeHtml(account.name || 'Cuenta')}</span></div>
            <div class="row"><span>FECHA:</span> <span>${new Date().toLocaleString()}</span></div>
            <div class="row"><span>ID TEMP:</span> <span>#${escapeHtml((account.id ?? '').toString().slice(-6))}</span></div>
          </div>

          ${note ? `
          <div style="border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 6px 0; margin: 10px 0; font-size: ${m.fontSize};">
            <strong>NOTA:</strong> <span style="white-space: pre-wrap;">${escapeHtml(note)}</span>
          </div>
          ` : ''}

          <table class="items">
            <thead>
              <tr>
                <th>DESCRIPCIÓN</th>
                <th style="text-align: center; white-space: nowrap;">CANT</th>
                <th style="text-align: right; white-space: nowrap;">TOTAL</th>
              </tr>
            </thead>
            <tbody>
              ${items.map(item => {
                const qty = Number(item.quantity || 0);
                const price = Number(item.price || 0);
                return `
                  <tr>
                    <td>${escapeHtml(item.name || 'Producto')}</td>
                    <td style="text-align: center; white-space: nowrap;">${qty}</td>
                    <td style="text-align: right; white-space: nowrap;">$${(price * qty).toFixed(2)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>

          <div class="total-section">
            <div class="row">
              <span>SUBTOTAL:</span>
              <span>$${subtotal.toFixed(2)}</span>
            </div>
            <div class="row total-row">
              <span>TOTAL A PAGAR:</span>
              <span>$${accountTotal.toFixed(2)}</span>
            </div>
          </div>

          <div class="disclaimer">
            ESTE DOCUMENTO NO ES UNA FACTURA VÁLIDA PARA CRÉDITO FISCAL.<br/>
            FAVOR DIRÍJASE A LA CAJA PARA EL PAGO FINAL Y RECIBIR SU FACTURA.
          </div>

          <div style="text-align: center; margin-top: 18px; font-size: 10px; color: #555;">
            ¡Gracias por visitarnos!
          </div>
        </body>
      </html>
    `;

    printHTML(html);
  };

  const handlePrintReceipt = (sale: any) => {
    if (!sale) return;
    const m = getPrintLayoutMetrics();
    const saleItems = Array.isArray(sale.items) ? sale.items : [];
    const saleSubtotal = Number(sale.subtotal ?? sale.total ?? 0);
    const saleDiscount = Number(sale.discount || 0);
    const saleItbis = Number(sale.itbis || 0);
    const saleTip = Number(sale.tipAmount || 0);
    const saleTotal = Number(sale.total || 0);
    const saleIdShort = escapeHtml((sale.id ?? '').toString().slice(-8));
    const customerName = sale.customerId
      ? (customersList.find(c => c.id === sale.customerId)?.name || 'Cliente')
      : '';
    const cashierName = sale.cashier || currentUser?.name || currentUser?.username || 'Cajero';

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Factura - ${escapeHtml(ticketConfig?.storeName || 'TIENDA')}</title>
          <style>
            *, *::before, *::after { box-sizing: border-box; }
            html, body { margin: 0 auto; padding: 0; background: #fff; color: #000; }
            body {
              font-family: ${m.fontFamily};
              font-weight: ${m.fontWeight};
              width: 100%;
              max-width: ${m.maxWidth};
              padding: ${m.padding};
              font-size: ${m.fontSize};
              line-height: 1.35;
              overflow-wrap: anywhere;
            }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 10px; }
            .logo { max-width: ${m.isOffice ? '55mm' : (m.is58 ? '32mm' : '40mm')}; max-height: ${m.isOffice ? '28mm' : '22mm'}; object-fit: contain; margin-bottom: 6px; }
            .store-name { font-size: ${m.storeNameSize}; font-weight: bold; text-transform: uppercase; letter-spacing: -0.5px; }
            .store-info { font-size: ${m.subFontSize}; line-height: 1.35; color: #222; }
            .ticket-info { font-size: ${m.fontSize}; margin: 10px 0; border-bottom: 1px dashed #666; padding-bottom: 8px; }
            .items { font-size: ${m.fontSize}; width: 100%; border-collapse: collapse; margin: 10px 0; }
            .items th {
              text-align: left;
              border-bottom: 2px solid #000;
              padding: 5px 2px;
              text-transform: uppercase;
              font-weight: 900;
              font-size: ${m.subFontSize};
            }
            .items td { padding: 5px 2px; border-bottom: 1px solid #ddd; vertical-align: top; }
            .totals {
              margin-top: 10px;
              font-size: ${m.totalsSize};
              font-weight: bold;
              border-top: 2px solid #000;
              padding-top: 8px;
              break-inside: avoid;
              page-break-inside: avoid;
            }
            .row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; margin: 3px 0; }
            .row span:last-child { flex-shrink: 0; white-space: nowrap; text-align: right; }
            .footer {
              border-top: 1px dashed #000;
              padding-top: 10px;
              margin-top: 16px;
              text-align: center;
              font-size: ${m.isOffice ? '12px' : '10px'};
              color: #444;
              break-inside: avoid;
              page-break-inside: avoid;
            }
            .office-header { display: ${m.isOffice ? 'flex' : 'none'}; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; }
            tr { break-inside: avoid; page-break-inside: avoid; }
            @media print {
              ${m.pageRule}
              body { margin: 0 auto; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          ${m.isOffice ? `
          <div class="office-header">
            <div style="text-align: left">
              ${ticketConfig?.showLogo && ticketConfig?.logo ? `<img src="${escapeHtml(ticketConfig.logo)}" class="logo" />` : ''}
            </div>
            <div style="text-align: right">
              <h1 style="margin: 0; font-size: 28px; color: #999; text-transform: uppercase;">FACTURA</h1>
              <div style="font-weight: bold;">#${saleIdShort}</div>
              <div>${formatPrintDate(sale.date)}</div>
            </div>
          </div>
          ` : ''}

          <div class="header" style="${m.isOffice ? 'text-align: left; border-bottom: none; padding-bottom: 0;' : ''}">
            ${!m.isOffice && ticketConfig?.showLogo && ticketConfig?.logo ? `<img src="${escapeHtml(ticketConfig.logo)}" class="logo" />` : ''}
            <div class="store-name">${escapeHtml(ticketConfig?.storeName || 'TIENDA')}</div>
            <div class="store-info">
              ${ticketConfig?.address ? `${escapeHtml(ticketConfig.address)}<br>` : ''}
              ${ticketConfig?.phone ? `Tel: ${escapeHtml(ticketConfig.phone)}<br>` : ''}
              ${ticketConfig?.rnc ? `${escapeHtml(taxIdLabel)}: ${escapeHtml(ticketConfig.rnc)}<br>` : ''}
              ${ticketConfig?.website ? escapeHtml(ticketConfig.website) : ''}
            </div>
          </div>

          <div class="ticket-info">
            <div class="row"><span>FECHA:</span> <span>${formatPrintDateTime(sale.date)}</span></div>
            <div class="row"><span>TICKET:</span> <span>#${saleIdShort}</span></div>
            <div class="row"><span>CAJERO:</span> <span>${escapeHtml(cashierName)}</span></div>
            ${customerName ? `<div class="row"><span>CLIENTE:</span> <span>${escapeHtml(customerName)}</span></div>` : ''}
            <div class="row"><span>MÉTODO PAGO:</span> <span style="text-transform: uppercase;">${escapeHtml(sale.paymentMethod || sale.method || 'efectivo')}</span></div>
            ${sale.employeeName ? `<div class="row"><span>EMPLEADO:</span> <span>${escapeHtml(sale.employeeName)}</span></div>` : ''}
            ${sale.status && sale.status !== 'completada' ? `<div style="color: #b91c1c; font-weight: bold; border: 2px solid #b91c1c; padding: 4px; text-align: center; margin: 8px 0; text-transform: uppercase; font-size: 1.1em;">ESTADO: ${escapeHtml(sale.status)}</div>` : ''}
          </div>

          ${sale.note ? `
          <div style="border-bottom: 1px dashed #666; padding-bottom: 6px; margin-bottom: 8px; font-size: ${m.subFontSize};">
            <strong>NOTA:</strong> <span style="white-space: pre-wrap;">${escapeHtml(sale.note)}</span>
          </div>
          ` : ''}

          <table class="items">
            <thead>
              <tr>
                <th>DESCRIPCIÓN</th>
                <th style="text-align: center; white-space: nowrap;">CANT</th>
                <th style="text-align: right; white-space: nowrap;">TOTAL</th>
              </tr>
            </thead>
            <tbody>
              ${saleItems.map((item: any) => {
                const qty = Number(item.quantity || 0);
                const price = Number(item.price || 0);
                const qtyLabel = qty.toString().includes('.') ? qty.toFixed(3) : qty.toString();
                return `
                  <tr>
                    <td>
                      <div style="font-weight: bold;">${escapeHtml(item.name || 'Producto')}</div>
                      ${m.isOffice ? `<div style="font-size: 11px; color: #555;">Precio Unit: $${price.toFixed(2)}</div>` : ''}
                    </td>
                    <td style="text-align: center; white-space: nowrap;">${qtyLabel}</td>
                    <td style="text-align: right; white-space: nowrap;">$${(price * qty).toFixed(2)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>

          <div class="totals">
            <div class="row"><span>SUBTOTAL:</span> <span>$${saleSubtotal.toFixed(2)}</span></div>
            ${saleDiscount > 0 ? `<div class="row" style="color: #b91c1c;"><span>DESCUENTO:</span> <span>-$${saleDiscount.toFixed(2)}</span></div>` : ''}
            ${saleItbis > 0 ? `<div class="row"><span>${escapeHtml(sale.taxName || taxName)} (${Number.isFinite(Number(sale.taxRate)) ? Number(sale.taxRate) : taxRate}%):</span> <span>$${saleItbis.toFixed(2)}</span></div>` : ''}
            ${saleTip > 0 ? `<div class="row" style="color: #15803d;"><span>PROPINA:</span> <span>$${saleTip.toFixed(2)}</span></div>` : ''}
            <div class="row" style="font-size: ${m.isOffice ? '20px' : (m.is58 ? '14px' : '16px')}; margin-top: 8px; border-top: 1px solid #000; padding-top: 8px;">
              <span>TOTAL DOP:</span> <span>$${saleTotal.toFixed(2)}</span>
            </div>
            
            ${sale.paymentMethod === 'dolares' && sale.usdInfo ? `
              <div class="row" style="color: #444; font-size: ${m.subFontSize}; margin-top: 8px;"><span>EQUIV. USD (Tasa: ${Number(sale.usdInfo.rate || 1).toFixed(2)}):</span> <span>$${(saleTotal / (Number(sale.usdInfo.rate) || 1)).toFixed(2)}</span></div>
              <div class="row" style="color: #444; font-size: ${m.subFontSize};"><span>RECIBIDO USD:</span> <span>$${Number(sale.usdInfo.received || 0).toFixed(2)}</span></div>
              <div class="row" style="color: #444; font-size: ${m.subFontSize};"><span>CAMBIO DOP:</span> <span>$${Number(sale.usdInfo.changeDop || 0).toFixed(2)}</span></div>
            ` : ''}
          </div>

          <div class="footer">
            <p style="font-weight: bold; margin: 0 0 4px;">${escapeHtml(ticketConfig?.message || '¡Gracias por su compra!')}</p>
            <p style="margin: 0;">¡GRACIAS POR PREFERIRNOS! - YG FACTURACIÓN v2.0</p>
          </div>
        </body>
      </html>
    `;

    printHTML(html);
  };

  const handleSendWhatsApp = (sale: any) => {
    const customer = customersList.find(c => c.id === sale.customerId);
    const phoneNumber = customer?.phone ? customer.phone.replace(/\D/g, '') : '';
    
    // Si no es un número dominicano válido (ej: solo 10 dígitos), agregar el código de área por defecto
    let finalPhone = phoneNumber;
    if (finalPhone.length === 10) {
      finalPhone = '1' + finalPhone; // Prefijo para RD si solo tiene 10 dígitos
    }

    const header = `*${ticketConfig.storeName.toUpperCase()}*\n`;
    const info = `📄 *RECIBO:* #${sale.id.toString().slice(-8)}\n📅 *FECHA:* ${new Date(sale.date).toLocaleString()}\n💳 *PAGO:* ${sale.paymentMethod.toUpperCase()}\n--------------------------------\n`;
    
    let items = '';
    sale.items.forEach((item: any) => {
      items += `🔹 ${item.name}\n   ${item.quantity} x $${item.price.toFixed(2)} = *$${(item.price * item.quantity).toFixed(2)}*\n`;
    });
    
    const footer = `--------------------------------\n💰 *SUBTOTAL:* $${sale.subtotal.toFixed(2)}\n${sale.discount > 0 ? `📉 *DESCUENTO:* -$${sale.discount.toFixed(2)}\n` : ''}${sale.tipAmount > 0 ? `✨ *PROPINA:* $${sale.tipAmount.toFixed(2)}\n` : ''}*🔥 TOTAL:* *$${sale.total.toFixed(2)}*\n\n${ticketConfig.message || '¡Gracias por su compra!'}\n_YG Market - Punto de Venta Inteligente_`;

    const fullMessage = encodeURIComponent(header + info + items + footer);
    const whatsappUrl = `https://wa.me/${finalPhone}?text=${fullMessage}`;
    
    window.open(whatsappUrl, '_blank');
  };

  const handleDownloadInvoicePDF = (sale: any) => {
    try {
      const doc = new jsPDF({
        unit: 'mm',
        format: 'a4',
        orientation: 'portrait'
      });

      const storeName = ticketConfig?.storeName || '';
      const address = ticketConfig?.address || '';
      const phone = ticketConfig?.phone || '';
      const rnc = ticketConfig?.rnc || '';
      const message = ticketConfig?.message || '¡Gracias por su compra!';
      const customer = customersList.find(c => c.id === sale.customerId);

      // Theme colors
      const primaryColor = [37, 99, 235]; // Royal Blue
      const darkTextColor = [31, 41, 55]; // Gray 800
      const lightGray = [243, 244, 246]; // Gray 100

      let y = 15;

      // Top Color Strip
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(0, 0, 210, 6, 'F');

      y = 18;

      // Logo & Header Info
      const hasLogo = ticketConfig?.showLogo && ticketConfig?.logo;
      const rawStoreName = (storeName || '').trim();
      const displayStoreName = (rawStoreName && rawStoreName.toUpperCase() !== 'TIENDA') ? rawStoreName.toUpperCase() : '';

      let logoBottomY = 15;

      if (hasLogo) {
        try {
          const imgData = ticketConfig.logo;
          const format = imgData.includes('data:image/png') ? 'PNG' : 'JPEG';
          // Render logo wide (108mm wide x 26mm high) across the top left section
          doc.addImage(imgData, format, 15, 10, 108, 26);
          logoBottomY = 37;
        } catch (e) {
          logoBottomY = 15;
        }
      }

      // Address & Phone details BELOW logo
      let detailsY = hasLogo ? logoBottomY + 3 : 15;

      if (displayStoreName) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text(displayStoreName, 15, detailsY);
        detailsY += 4.5;
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 100, 100);

      if (address) {
        doc.text(address, 15, detailsY);
        detailsY += 4;
      }
      if (phone || rnc) {
        doc.text(`Tel: ${phone || 'N/A'} ${rnc ? `| ${taxIdLabel}: ${rnc}` : ''}`, 15, detailsY);
        detailsY += 4;
      }

      // Right Header Box (Factura Info)
      doc.setFillColor(245, 247, 250);
      doc.roundedRect(130, 10, 65, 27, 3, 3, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text('FACTURA DE VENTA', 135, 18);

      doc.setFontSize(8.5);
      doc.setTextColor(60, 60, 60);
      doc.text(`Nº Factura: #${sale.id.toString().slice(-8)}`, 135, 24);
      doc.text(`Fecha: ${new Date(sale.date).toLocaleDateString()}`, 135, 29);
      doc.text(`Hora: ${new Date(sale.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, 135, 34);

      y = Math.max(52, detailsY + 3);

      // Customer & Sale Meta
      doc.setFillColor(lightGray[0], lightGray[1], lightGray[2]);
      doc.roundedRect(15, y, 180, 20, 2, 2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);

      doc.text('FACTURADO A:', 20, y + 6);
      doc.setFont('helvetica', 'normal');
      doc.text(customer ? customer.name : 'CLIENTE GENÉRICO', 50, y + 6);

      if (customer?.rnc) {
        doc.setFont('helvetica', 'bold');
        doc.text(`${taxIdLabel.toUpperCase()}:`, 20, y + 12);
        doc.setFont('helvetica', 'normal');
        doc.text(customer.rnc, 50, y + 12);
      }

      doc.setFont('helvetica', 'bold');
      doc.text('MÉTODO PAGO:', 120, y + 6);
      doc.setFont('helvetica', 'normal');
      doc.text(sale.paymentMethod.toUpperCase(), 155, y + 6);

      doc.setFont('helvetica', 'bold');
      doc.text('CAJERO:', 120, y + 12);
      doc.setFont('helvetica', 'normal');
      doc.text(sale.cashier || currentUser?.name || currentUser?.username || 'Cajero', 155, y + 12);

      if (sale.employeeName) {
        doc.setFont('helvetica', 'bold');
        doc.text('ATENDIDO POR:', 120, y + 16);
        doc.setFont('helvetica', 'normal');
        doc.text(sale.employeeName, 155, y + 16);
      }

      y = 78;

      // Table Header
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(15, y, 180, 7, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(255, 255, 255);
      doc.text('DESCRIPCIÓN', 20, y + 5);
      doc.text('CANT', 125, y + 5, { align: 'center' });
      doc.text('PRECIO UNT.', 155, y + 5, { align: 'right' });
      doc.text('TOTAL DOP', 190, y + 5, { align: 'right' });

      y += 7;

      // Items Rows
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);

      sale.items.forEach((item: any, idx: number) => {
        if (idx % 2 === 1) {
          doc.setFillColor(250, 250, 250);
          doc.rect(15, y, 180, 7, 'F');
        }

        const itemQty = item.quantity.toString().includes('.') ? item.quantity.toFixed(3) : item.quantity.toString();
        const itemTotal = (item.price * item.quantity).toFixed(2);
        const nameText = item.name.length > 52 ? item.name.substring(0, 49) + '...' : item.name;

        doc.text(nameText, 20, y + 5);
        doc.text(itemQty, 125, y + 5, { align: 'center' });
        doc.text(`$${item.price.toFixed(2)}`, 155, y + 5, { align: 'right' });
        doc.text(`$${itemTotal}`, 190, y + 5, { align: 'right' });

        y += 7;

        if (y > 255) {
          doc.addPage();
          y = 20;
        }
      });

      // Divider Line
      doc.setDrawColor(220, 220, 220);
      doc.line(15, y + 1, 195, y + 1);
      y += 6;

      // Totals Box
      const rightX = 190;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text('Subtotal:', 140, y);
      doc.text(`$${sale.subtotal.toFixed(2)}`, rightX, y, { align: 'right' });
      y += 5;

      if (sale.discount > 0) {
        doc.setTextColor(220, 38, 38);
        doc.text('Descuento:', 140, y);
        doc.text(`-$${sale.discount.toFixed(2)}`, rightX, y, { align: 'right' });
        doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
        y += 5;
      }

      if (sale.tipAmount > 0) {
        doc.text('Propina:', 140, y);
        doc.text(`$${sale.tipAmount.toFixed(2)}`, rightX, y, { align: 'right' });
        y += 5;
      }

      // Total Box
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.roundedRect(125, y, 70, 9, 2, 2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(255, 255, 255);
      doc.text('TOTAL DOP:', 130, y + 6);
      doc.text(`$${sale.total.toFixed(2)}`, rightX - 2, y + 6, { align: 'right' });

      y += 15;

      if (sale.note) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
        doc.text('Nota:', 15, y);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(80, 80, 80);
        doc.text(sale.note, 25, y);
        y += 8;
      }

      // Footer Message
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text(message, 105, 280, { align: 'center' });
      doc.text('YG Facturación v2.0 - Documento Oficial en PDF', 105, 285, { align: 'center' });

      doc.save(`Factura_${sale.id.toString().slice(-8)}.pdf`);
      showMessage('Factura PDF descargada con éxito', 'success');
    } catch (err) {
      console.error('Error generando PDF:', err);
      showMessage('Error al descargar la factura en PDF', 'error');
    }
  };

  const handleOpenDrawer = () => {
    if (!ticketConfig.openDrawerOnPrint) {
      showMessage('La apertura de gaveta está desactivada en configuración', 'info');
      return;
    }

    // Un documento mínimo que dispara el comando de impresión.
    // La mayoría de los drivers están configurados para abrir la gaveta al inicio o fin del trabajo.
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            @page { size: auto; margin: 0; }
            body { margin: 0; padding: 0; font-size: 8px; font-family: monospace; color: #fff; }
          </style>
        </head>
        <body>OPEN_DRAWER</body>
      </html>
    `;
    printHTML(html);
    showMessage('Abriendo gaveta...', 'success');
  };

  const handlePrintSalesReport = () => {
    const filteredSales = salesHistory
      .filter((sale: any) => {
        const saleDate = (sale.date || '').split('T')[0];
        const dateMatch = saleDate >= salesStartDate && saleDate <= salesEndDate;
        if (!dateMatch) return false;
        if (!selectedProductFilterId) return true;
        return Array.isArray(sale.items) && sale.items.some((i: any) => i.id?.toString() === selectedProductFilterId.toString());
      })
      .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (filteredSales.length === 0) {
      showMessage('No hay ventas con los filtros seleccionados en este periodo', 'info');
      return;
    }

    const totalSum = filteredSales.reduce((acc: number, s: any) => acc + Number(s.total || 0), 0);
    const activeFilteredProduct = productsList.find(p => p.id?.toString() === selectedProductFilterId.toString());
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Reporte de Ventas - ${escapeHtml(salesStartDate)} a ${escapeHtml(salesEndDate)}</title>
          <style>
            *, *::before, *::after { box-sizing: border-box; }
            body { font-family: 'Inter', 'Segoe UI', Arial, sans-serif; width: 100%; max-width: 190mm; margin: 0 auto; padding: 0; color: #111; font-size: 12px; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 14px; }
            .store-name { font-size: 20px; font-weight: 900; text-transform: uppercase; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th { text-align: left; border-bottom: 2px solid #000; padding: 6px 4px; font-size: 10px; text-transform: uppercase; }
            td { padding: 6px 4px; border-bottom: 1px solid #e5e7eb; font-size: 11px; vertical-align: top; }
            tr { break-inside: avoid; page-break-inside: avoid; }
            .summary { margin-top: 14px; border-top: 2px solid #000; padding-top: 8px; display: flex; justify-content: space-between; font-size: 14px; font-weight: 900; break-inside: avoid; }
            @media print {
              @page { size: auto; margin: 10mm; }
              body { margin: 0 auto; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="store-name">${escapeHtml(ticketConfig?.storeName || 'TIENDA')}</div>
              <div style="font-size: 11px; color: #444;">${escapeHtml(ticketConfig?.address || '')}</div>
              <div style="font-size: 11px; color: #444;">${ticketConfig?.phone ? `Tel: ${escapeHtml(ticketConfig.phone)}` : ''} ${ticketConfig?.rnc ? `| ${escapeHtml(taxIdLabel)}: ${escapeHtml(ticketConfig.rnc)}` : ''}</div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 16px; font-weight: 900;">REPORTE DE VENTAS</div>
              <div>Del ${escapeHtml(salesStartDate)} al ${escapeHtml(salesEndDate)}</div>
              ${activeFilteredProduct ? `<div>Producto: ${escapeHtml(activeFilteredProduct.name)}</div>` : ''}
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha</th>
                <th>Productos</th>
                <th>Cliente</th>
                <th>Método</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${filteredSales.map((s: any) => {
                const cust = customersList.find(c => c.id === s.customerId)?.name || 'Mostrador';
                const itemsText = (Array.isArray(s.items) ? s.items : []).map((i: any) => `${escapeHtml(i.name)} (x${Number(i.quantity || 0)})`).join(', ');
                return `
                  <tr>
                    <td style="white-space: nowrap;">#${escapeHtml((s.id ?? '').toString().slice(-6))}</td>
                    <td style="white-space: nowrap;">${formatPrintDateTime(s.date)}</td>
                    <td>${itemsText}</td>
                    <td>${escapeHtml(cust)}</td>
                    <td style="text-transform: uppercase; white-space: nowrap;">${escapeHtml(s.paymentMethod || s.method || 'efectivo')}</td>
                    <td style="text-align: right; font-weight: bold; white-space: nowrap;">$${Number(s.total || 0).toFixed(2)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
          <div class="summary">
            <span>TOTAL DE VENTAS (${filteredSales.length})</span>
            <span>$${totalSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </body>
      </html>
    `;
    printHTML(html);
  };

  const handlePrintInventoryReport = () => {
    const filteredProducts = productsList.filter(p =>
      !searchTerm || (p.name || '').toLowerCase().includes(searchTerm.toLowerCase()) || (p.id ?? '').toString().includes(searchTerm)
    );
    const totalUnits = filteredProducts.reduce((acc, p) => acc + Number(p.stock || 0), 0);
    const totalInvestment = filteredProducts.reduce((acc, p) => acc + (Number(p.stock || 0) * Number(p.costPrice || 0)), 0);
    const totalRetail = filteredProducts.reduce((acc, p) => acc + (Number(p.stock || 0) * Number(p.price || 0)), 0);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Reporte de Inventario - ${escapeHtml(ticketConfig?.storeName || 'TIENDA')}</title>
          <style>
            *, *::before, *::after { box-sizing: border-box; }
            body { font-family: 'Inter', 'Segoe UI', Arial, sans-serif; width: 100%; max-width: 190mm; margin: 0 auto; padding: 0; color: #111; font-size: 11px; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 12px; }
            .store-name { font-size: 20px; font-weight: 900; text-transform: uppercase; }
            .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
            .stat-box { border: 1px solid #d1d5db; padding: 6px 8px; border-radius: 6px; }
            .stat-label { font-size: 9px; text-transform: uppercase; color: #6b7280; font-weight: bold; }
            .stat-val { font-size: 14px; font-weight: 900; }
            table { width: 100%; border-collapse: collapse; }
            th { text-align: left; border-bottom: 2px solid #000; padding: 6px 4px; font-size: 10px; text-transform: uppercase; }
            td { padding: 5px 4px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
            tr { break-inside: avoid; page-break-inside: avoid; }
            @media print {
              @page { size: auto; margin: 10mm; }
              body { margin: 0 auto; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="store-name">${escapeHtml(ticketConfig?.storeName || 'TIENDA')}</div>
              <div style="color: #444;">${escapeHtml(ticketConfig?.address || '')}</div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 16px; font-weight: 900;">CONTROL DE INVENTARIO</div>
              <div>Fecha: ${new Date().toLocaleString()}</div>
            </div>
          </div>
          <div class="stats">
            <div class="stat-box"><div class="stat-label">Productos</div><div class="stat-val">${filteredProducts.length}</div></div>
            <div class="stat-box"><div class="stat-label">Unidades en Stock</div><div class="stat-val">${totalUnits.toLocaleString()}</div></div>
            <div class="stat-box"><div class="stat-label">Inversión / Valor Venta</div><div class="stat-val">$${totalInvestment.toLocaleString(undefined, { minimumFractionDigits: 2 })} / $${totalRetail.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div></div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Descripción</th>
                <th>Depto.</th>
                <th style="text-align: right;">Costo</th>
                <th style="text-align: right;">Venta</th>
                <th style="text-align: center;">Stock</th>
                <th style="text-align: right;">Valor</th>
              </tr>
            </thead>
            <tbody>
              ${filteredProducts.map(p => {
                const stock = Number(p.stock || 0);
                const cost = Number(p.costPrice || 0);
                const price = Number(p.price || 0);
                return `
                  <tr>
                    <td style="white-space: nowrap;">#${escapeHtml(p.barcode || p.id)}</td>
                    <td>${escapeHtml(p.name || p.description || 'Producto')}</td>
                    <td>${escapeHtml(p.category || p.department || 'General')}</td>
                    <td style="text-align: right; white-space: nowrap;">$${cost.toFixed(2)}</td>
                    <td style="text-align: right; white-space: nowrap;">$${price.toFixed(2)}</td>
                    <td style="text-align: center; white-space: nowrap; font-weight: bold;">${stock}</td>
                    <td style="text-align: right; white-space: nowrap; font-weight: bold;">$${(stock * price).toFixed(2)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;
    printHTML(html);
  };

  // Keyboard Shortcuts Support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // General Navigation
      if (e.key === 'Escape') {
        if (isCheckoutOpen) setIsCheckoutOpen(false);
        if (showNoteDialog) setShowNoteDialog(false);
        if (showCommonProductDialog) setShowCommonProductDialog(false);
      }

      // Checkout Shortcuts
      if (isCheckoutOpen) {
        if (e.key === 'F1') { e.preventDefault(); confirmSale('print'); }
        if (e.key === 'F2') { e.preventDefault(); confirmSale('none'); }
        if (e.key === 'F3') { e.preventDefault(); confirmSale('whatsapp'); }
      }

      // POS General Shortcuts
      if (currentView === 'ventas' && !isCheckoutOpen) {
        // Ignorar atajos si el foco está en un formulario activo (no en el buscador principal de ventas)
        const isInputField = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
        if (isInputField && document.activeElement !== ventasSearchRef.current) {
          // Solo permitir atajos si se usan con modificadores (Ctrl/Alt)
          if (!e.ctrlKey && !e.altKey && !e.metaKey) {
            return;
          }
        }

        if (e.key === 'F4') { e.preventDefault(); setShowNoteDialog(true); }
        if (e.key === 'F10') { e.preventDefault(); handleCheckout(); }
        // Para F9 (Producto Común) requerimos obligatoriamente Ctrl + F9 para evitar interferencia de lectores chinos/genéricos
        if (e.key === 'F9' && e.ctrlKey) { e.preventDefault(); setShowCommonProductDialog(true); }
        if (e.key === 'F12') { e.preventDefault(); handleOpenDrawer(); }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCheckoutOpen, showNoteDialog, showCommonProductDialog, currentView, cart.length, total]);

  const saveProduct = (): boolean => {
    if (isSavingProductRef.current) return false;

    const cleanBarcode = (productForm.barcode || '').toString().trim();
    const cleanDescription = (productForm.description || '').toString().trim();
    const cleanSellPrice = Number(productForm.sellPrice);

    if (!cleanDescription) {
      setProductError('(debe ingresar un nombre o descripción)');
      setTimeout(() => setProductError(null), 3000);
      return false;
    }

    if (!Number.isFinite(cleanSellPrice) || cleanSellPrice < 0) {
      setProductError('(el precio de venta no es válido)');
      setTimeout(() => setProductError(null), 3000);
      return false;
    }

    // Check duplicate barcode across ALL existing products (and prevent empty-barcode exact-name double saves)
    if (productMode === 'nuevo') {
      const duplicateBarcode = cleanBarcode
        ? productsList.some(p =>
            (p.barcode || '').toString().trim().toLowerCase() === cleanBarcode.toLowerCase() ||
            String(p.id) === cleanBarcode
          )
        : productsList.some(p =>
            (p.name || p.description || '').toString().trim().toLowerCase() === cleanDescription.toLowerCase() &&
            !(p.barcode || '').toString().trim()
          );

      if (duplicateBarcode) {
        setProductError('(código asignado a otro producto)');
        setTimeout(() => setProductError(null), 3000);
        return false;
      }
    } else if (cleanBarcode) {
      const conflictOther = productsList.some(p =>
        String(p.id) !== String(editingProductId) &&
        ((p.barcode || '').toString().trim().toLowerCase() === cleanBarcode.toLowerCase() ||
          String(p.id) === cleanBarcode)
      );
      if (conflictOther) {
        setProductError('(código asignado a otro producto)');
        setTimeout(() => setProductError(null), 3000);
        return false;
      }
    }

    isSavingProductRef.current = true;
    try {
      const assignedDept = (productForm.department || 'Sin Departamento').trim() || 'Sin Departamento';
      const stockNum = Number.isFinite(Number(productForm.currentStock)) ? Number(productForm.currentStock) : 0;

      if (productMode === 'nuevo') {
        const newId = generateUniqueProductId(productsList);
        const finalBarcode = cleanBarcode || String(newId);
        const newProduct = {
          ...productForm,
          id: newId,
          barcode: finalBarcode,
          description: cleanDescription,
          name: cleanDescription,
          sellPrice: cleanSellPrice,
          price: cleanSellPrice,
          category: assignedDept,
          department: assignedDept,
          stock: stockNum,
          currentStock: stockNum
        };
        setProductsList(prev => deduplicateProducts([...prev, newProduct]));
        cloudSync.saveProduct(newProduct);

        // Reset form immediately so double-clicking or double-Enter cannot create duplicates
        setProductForm({
          barcode: '',
          description: '',
          sellType: 'unit',
          costPrice: 0,
          sellPrice: 0,
          wholesalePrice: 0,
          department: 'Sin Departamento',
          useInventory: true,
          currentStock: 0,
          minStock: 0,
          image: null
        });
      } else {
        const existingTarget = productsList.find(p => String(p.id) === String(editingProductId));
        const resolvedId = existingTarget?.id ?? editingProductId ?? generateUniqueProductId(productsList);
        const updatedProduct = {
          ...existingTarget,
          ...productForm,
          id: resolvedId,
          barcode: cleanBarcode || existingTarget?.barcode || String(resolvedId),
          description: cleanDescription,
          name: cleanDescription,
          sellPrice: cleanSellPrice,
          price: cleanSellPrice,
          category: assignedDept,
          department: assignedDept,
          stock: stockNum,
          currentStock: stockNum
        };
        setProductsList(prev => deduplicateProducts(prev.map(p =>
          String(p.id) === String(editingProductId) ? updatedProduct : p
        )));
        cloudSync.saveProduct(updatedProduct);
        setEditingProductId(null);
      }

      setProductSuccess(true);
      setTimeout(() => {
        setProductSuccess(false);
      }, 2000);
      return true;
    } finally {
      setTimeout(() => {
        isSavingProductRef.current = false;
      }, 300);
    }
  };

  return (
    <div className="min-h-screen bg-yellow-50 font-sans text-gray-900 selection:bg-yellow-200 overflow-x-hidden">
      
      {/* Overlay de Suscripción Vencida (Cloud) */}
      <AnimatePresence>
        {isSubscriptionExpired && (() => {
          const subCopy = {
            es: {
              title: 'Servicio Suspendido',
              desc: 'Tu suscripción mensual o periodo de prueba de',
              descEnd: 'ha vencido. Para reactivar tu cuenta y continuar con la sincronización y respaldos en la nube, contacta a soporte para renovar.',
              expiredOn: 'Tu cuenta venció el:',
              accountId: 'ID DE CUENTA:',
              emailLabel: 'CORREO:',
              renewBtn: 'RENOVAR POR WHATSAPP',
              logoutBtn: 'Cerrar Sesión Cloud',
              waMsg: `Hola, deseo renovar mi suscripción mensual. ID de cuenta: ${fbUser?.uid || 'S/N'} | Correo: ${fbUser?.email || 'N/A'}`,
              locale: 'es'
            },
            en: {
              title: 'Service Suspended',
              desc: 'Your monthly subscription or free trial for',
              descEnd: 'has expired. To reactivate your account and keep cloud sync and backups active, please contact support to renew.',
              expiredOn: 'Account expired on:',
              accountId: 'ACCOUNT ID:',
              emailLabel: 'EMAIL:',
              renewBtn: 'RENEW VIA WHATSAPP',
              logoutBtn: 'Sign Out Cloud',
              waMsg: `Hello, I would like to renew my monthly subscription. Account ID: ${fbUser?.uid || 'N/A'} | Email: ${fbUser?.email || 'N/A'}`,
              locale: 'en'
            },
            fr: {
              title: 'Service Suspendu',
              desc: 'Votre abonnement mensuel ou période d’essai pour',
              descEnd: 'a expiré. Pour réactiver votre compte et continuer la synchronisation et les sauvegardes cloud, contactez le support.',
              expiredOn: 'Compte expiré le :',
              accountId: 'ID COMPTE :',
              emailLabel: 'E-MAIL :',
              renewBtn: 'RENOUVELER PAR WHATSAPP',
              logoutBtn: 'Déconnexion Cloud',
              waMsg: `Bonjour, je souhaite renouveler mon abonnement mensuel. ID compte : ${fbUser?.uid || 'N/A'} | E-mail : ${fbUser?.email || 'N/A'}`,
              locale: 'fr'
            },
            pt: {
              title: 'Serviço Suspenso',
              desc: 'Sua assinatura mensal ou período de teste de',
              descEnd: 'expirou. Para reativar sua conta e manter a sincronização e backups na nuvem, entre em contato com o suporte para renovar.',
              expiredOn: 'Sua conta expirou em:',
              accountId: 'ID DA CONTA:',
              emailLabel: 'E-MAIL:',
              renewBtn: 'RENOVAR PELO WHATSAPP',
              logoutBtn: 'Sair da Nuvem',
              waMsg: `Olá, gostaria de renovar minha assinatura mensal. ID da conta: ${fbUser?.uid || 'N/A'} | E-mail: ${fbUser?.email || 'N/A'}`,
              locale: 'pt'
            }
          }[currentLanguage] || {
            title: 'Servicio Suspendido',
            desc: 'Tu suscripción mensual o periodo de prueba de',
            descEnd: 'ha vencido. Para reactivar tu cuenta, contacta a soporte para renovar.',
            expiredOn: 'Tu cuenta venció el:',
            accountId: 'ID DE CUENTA:',
            emailLabel: 'CORREO:',
            renewBtn: 'RENOVAR POR WHATSAPP',
            logoutBtn: 'Cerrar Sesión Cloud',
            waMsg: `Hola, deseo renovar mi suscripción mensual. ID: ${fbUser?.uid || 'S/N'}`,
            locale: 'es'
          };
          const isManuallyPaused = businessInfo?.status === 'expired';
          const pausedCopy = {
            es: {
              descEnd: 'se encuentra suspendido temporalmente. Para reactivar tu acceso y continuar usando el sistema, contacta a soporte.',
              statusLabel: 'Estado de la cuenta:',
              statusValue: 'Acceso suspendido'
            },
            en: {
              descEnd: 'is temporarily suspended. To reactivate your access and continue using the system, please contact support.',
              statusLabel: 'Account status:',
              statusValue: 'Access suspended'
            },
            fr: {
              descEnd: 'est temporairement suspendu. Pour réactiver votre accès et continuer à utiliser le système, contactez le support.',
              statusLabel: 'Statut du compte :',
              statusValue: 'Accès suspendu'
            },
            pt: {
              descEnd: 'está temporariamente suspenso. Para reativar seu acesso e continuar usando o sistema, entre em contato com o suporte.',
              statusLabel: 'Status da conta:',
              statusValue: 'Acesso suspenso'
            }
          }[currentLanguage] || {
            descEnd: 'se encuentra suspendido temporalmente. Para reactivar tu acceso, contacta a soporte.',
            statusLabel: 'Estado de la cuenta:',
            statusValue: 'Acceso suspendido'
          };
          const expDate = businessInfo?.subscriptionEndDate ? new Date(businessInfo.subscriptionEndDate) : null;
          const formattedExpDate = expDate && !isNaN(expDate.getTime())
            ? expDate.toLocaleDateString(subCopy.locale, { day: 'numeric', month: 'long', year: 'numeric' })
            : '—';
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-red-900/95 backdrop-blur-md z-[1000] flex items-center justify-center p-6 text-center"
            >
              <motion.div
                initial={{ scale: 0.9, y: 30 }}
                animate={{ scale: 1, y: 0 }}
                className="bg-white rounded-[3rem] p-8 sm:p-12 max-w-xl w-full shadow-2xl border-8 border-red-500"
              >
                <div className="bg-red-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                  <AlertTriangle size={48} className="text-red-600" />
                </div>
                <h2 className="text-3xl sm:text-4xl font-black text-gray-800 uppercase italic tracking-tighter mb-3">{subCopy.title}</h2>
                <p className="text-base sm:text-lg font-bold text-gray-500 mb-6 leading-snug">
                  {isManuallyPaused
                    ? (
                      <>
                        {currentLanguage === 'en' ? 'Your access to ' : currentLanguage === 'fr' ? 'Votre accès à ' : currentLanguage === 'pt' ? 'Seu acesso a ' : 'Tu acceso a '}
                        <span className="text-red-600 font-black">Y.G Facturación Cloud</span> {pausedCopy.descEnd}
                      </>
                    )
                    : (
                      <>
                        {subCopy.desc} <span className="text-red-600 font-black">Y.G Facturación Cloud</span> {subCopy.descEnd}
                      </>
                    )}
                </p>

                <div className="bg-gray-50 rounded-3xl p-5 mb-8 border-2 border-gray-100">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
                    {isManuallyPaused ? pausedCopy.statusLabel : subCopy.expiredOn}
                  </p>
                  <p className="text-2xl font-black text-red-700 mb-3">
                    {isManuallyPaused ? pausedCopy.statusValue : formattedExpDate}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-[10px] font-bold">
                      {subCopy.accountId} {fbUser?.uid ? fbUser.uid.slice(0, 8) : 'S/N'}
                    </span>
                    {fbUser?.email && (
                      <span className="bg-gray-200 text-gray-700 px-3 py-1 rounded-full text-[10px] font-bold">
                        {subCopy.emailLabel} {fbUser.email}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <a
                    href={`https://wa.me/18298925070?text=${encodeURIComponent(subCopy.waMsg)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 bg-green-500 hover:bg-green-600 text-white py-4 px-5 rounded-2xl font-black text-base shadow-[0_6px_0_0_rgba(21,128,61,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
                  >
                    {subCopy.renewBtn}
                  </a>
                  <button
                    onClick={handleLogoutCloud}
                    className="sm:w-48 bg-gray-100 text-gray-600 py-4 px-5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-gray-200 transition-all"
                  >
                    {subCopy.logoutBtn}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Overlay de Login */}
      <AnimatePresence>
        {showLogin && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1000] bg-red-900 flex items-center justify-center p-4 overflow-hidden"
          >
            {/* Background pattern */}
            <div className="absolute inset-0 opacity-10 pointer-events-none">
              <div className="absolute top-0 left-0 w-full h-full" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
            </div>

            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-lg bg-white rounded-[2.5rem] sm:rounded-[4rem] shadow-2xl p-6 sm:p-10 relative overflow-hidden border-[6px] sm:border-8 border-yellow-400"
            >
              {currentUser && (
                <button 
                  onClick={() => setShowLogin(false)}
                  className="absolute top-6 right-6 p-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl transition-colors"
                >
                  <X size={24} />
                </button>
              )}
              <div className="flex flex-col items-center text-center mb-10">
                <div className="bg-yellow-400 p-6 rounded-[2.5rem] shadow-xl rotate-3 mb-6 border-4 border-red-700">
                  <ShoppingCart className="text-red-700" size={64} />
                </div>
                <h1 className="text-3xl sm:text-5xl font-black text-red-700 tracking-tighter italic">Y.G <span className="text-yellow-400 drop-shadow-md uppercase">Facturación</span></h1>
                <p className="text-gray-400 font-bold uppercase tracking-widest text-sm mt-2">Sistema de Punto de Venta</p>
              </div>

              <div className="space-y-4 max-h-[420px] overflow-y-auto pr-2 custom-scrollbar">
                {!selectedUserForLogin ? (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      {usersList.filter(u => u.active).map(user => (
                        <button
                          key={user.id}
                          onClick={() => {
                            setSelectedUserForLogin(user);
                            setLoginPin('');
                          }}
                          className="flex flex-col items-center gap-3 p-6 bg-gray-50 border-4 border-gray-100 rounded-3xl hover:bg-yellow-50 hover:border-yellow-400 transition-all group"
                        >
                          <div className="bg-white p-4 rounded-2xl shadow-sm border-2 border-gray-100 group-hover:scale-110 transition-transform">
                            <User className="text-red-600" size={32} />
                          </div>
                          <span className="font-black text-gray-700 uppercase italic tracking-tighter">{user.name}</span>
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{user.role}</span>
                        </button>
                      ))}
                    </div>

                    {!fbUser && (
                      <div className="mt-8 pt-6 border-t-2 border-gray-100 flex flex-col gap-3">
                        <p className="text-center text-[10px] font-black text-gray-400 uppercase tracking-widest">
                          {currentLanguage === 'en'
                            ? 'Start your 7-day free trial'
                            : currentLanguage === 'fr'
                              ? 'Commencez votre essai gratuit de 7 jours'
                              : currentLanguage === 'pt'
                                ? 'Comece seu teste grátis de 7 dias'
                                : 'Comienza tus 7 días de prueba gratis'}
                        </p>
                        <button
                          type="button"
                          onClick={handleGoogleAuth}
                          disabled={isAuthLoading}
                          className="w-full bg-white hover:bg-gray-50 text-gray-800 border-2 border-gray-200 hover:border-blue-400 py-3.5 px-4 rounded-2xl font-black text-sm shadow-sm active:translate-y-0.5 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                        >
                          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/>
                            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
                            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
                          </svg>
                          <span>
                            {isAuthLoading
                              ? 'CONECTANDO...'
                              : currentLanguage === 'en'
                                ? 'CONTINUE WITH GOOGLE'
                                : currentLanguage === 'fr'
                                  ? 'CONTINUER AVEC GOOGLE'
                                  : currentLanguage === 'pt'
                                    ? 'CONTINUAR COM GOOGLE'
                                    : 'CONTINUAR CON GOOGLE'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowCloudModal(true)}
                          className="w-full py-2 text-xs font-black text-blue-600 hover:text-blue-700 uppercase tracking-wider hover:bg-blue-50 rounded-xl transition-all"
                        >
                          {currentLanguage === 'en'
                            ? 'Sign in with email & password'
                            : currentLanguage === 'fr'
                              ? 'Se connecter par e-mail'
                              : currentLanguage === 'pt'
                                ? 'Entrar com e-mail e senha'
                                : 'Entrar con correo y contraseña'}
                        </button>
                        {googleAuthError && (
                          <div className="bg-red-50 border-2 border-red-300 text-red-700 rounded-xl p-3 text-xs font-bold text-left leading-snug">
                            {googleAuthError}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center">
                    <button 
                      onClick={() => setSelectedUserForLogin(null)}
                      className="mb-4 text-gray-400 hover:text-red-600 flex items-center gap-1 font-black text-xs uppercase"
                    >
                      <ArrowRight className="rotate-180" size={14} /> Volver a usuarios
                    </button>
                    <div className="bg-red-50 p-6 rounded-[2.5rem] border-4 border-red-100 flex flex-col items-center w-full">
                      <div className="bg-white p-4 rounded-2xl shadow-sm border-2 border-red-100 mb-4">
                        <Lock className="text-red-600" size={32} />
                      </div>
                      <h3 className="text-xl font-black text-red-700 uppercase italic tracking-tighter mb-1">{selectedUserForLogin.name}</h3>
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Ingrese su código de acceso</p>
                      
                      <div className="flex gap-3 mb-8">
                        {[1, 2, 3, 4].map((_, i) => (
                          <div 
                            key={i} 
                            className={`w-4 h-4 rounded-full border-2 transition-all ${
                              loginPin.length > i ? 'bg-red-600 border-red-600 scale-110' : 'bg-transparent border-gray-300'
                            }`}
                          />
                        ))}
                      </div>

                      <div className="grid grid-cols-3 gap-3 w-full max-w-[280px]">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].map((btn) => (
                          <button
                            key={btn.toString()}
                            onClick={() => {
                              if (btn === 'C') setLoginPin('');
                              else if (btn === 'OK') {
                                if (loginPin.length > 0) handleLogin(selectedUserForLogin, loginPin);
                              } else if (loginPin.length < 4) {
                                const newPin = loginPin + btn;
                                setLoginPin(newPin);
                                if (newPin.length === 4) {
                                  setTimeout(() => handleLogin(selectedUserForLogin, newPin), 200);
                                }
                              }
                            }}
                            className={`h-16 rounded-2xl font-black text-xl flex items-center justify-center transition-all shadow-[0_4px_0_0_rgba(0,0,0,0.1)] active:translate-y-1 active:shadow-none ${
                              btn === 'OK' 
                                ? 'bg-green-500 text-white shadow-green-700' 
                                : btn === 'C' 
                                  ? 'bg-red-500 text-white shadow-red-700' 
                                  : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-100'
                            }`}
                          >
                            {btn}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-12 text-center">
                <p className="text-[10px] text-gray-300 font-bold uppercase tracking-widest leading-relaxed">
                  Terminal autorizada para uso exclusivo de personal de Y.G Facturación.<br/>
                  Versión Pro 2.0 - 2026
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de Sincronización en la Nube */}
      <AnimatePresence>
        {showCloudModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1000] bg-red-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-hidden"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl p-6 sm:p-8 relative overflow-hidden border-4 border-blue-400"
            >
              <button 
                onClick={() => setShowCloudModal(false)}
                className="absolute top-5 right-5 p-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-2xl transition-colors"
              >
                <X size={20} />
              </button>

              <div className="flex flex-col items-center text-center mb-6">
                <div className="bg-blue-100 p-4 rounded-2xl mb-3">
                  <Cloud className="text-blue-600" size={40} />
                </div>
                <h3 className="text-xl font-black text-gray-800 uppercase italic tracking-tighter">Sincronización en la Nube</h3>
                <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1">Conecte su cuenta para respaldo en tiempo real</p>
              </div>

              {!fbUser ? (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={handleGoogleAuth}
                    disabled={isAuthLoading}
                    className="w-full bg-white hover:bg-gray-50 text-gray-800 border-2 border-gray-200 hover:border-blue-400 py-3.5 px-4 rounded-xl font-black text-xs uppercase tracking-wider shadow-sm active:translate-y-0.5 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                  >
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/>
                      <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
                    </svg>
                    <span>
                      {isAuthLoading
                        ? 'CONECTANDO...'
                        : currentLanguage === 'en'
                          ? 'Continue with Google'
                          : currentLanguage === 'fr'
                            ? 'Continuer avec Google'
                            : currentLanguage === 'pt'
                              ? 'Continuar com Google'
                              : 'Continuar con Google'}
                    </span>
                  </button>
                  {googleAuthError && (
                    <div className="bg-red-50 border-2 border-red-300 text-red-700 rounded-xl p-3 text-xs font-bold text-left leading-snug">
                      {googleAuthError}
                    </div>
                  )}

                  <div className="flex items-center gap-3 py-1">
                    <div className="flex-1 h-px bg-gray-200" />
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                      {currentLanguage === 'en' ? 'or with email' : currentLanguage === 'fr' ? 'ou par e-mail' : currentLanguage === 'pt' ? 'ou com e-mail' : 'o con correo'}
                    </span>
                    <div className="flex-1 h-px bg-gray-200" />
                  </div>

                  <form onSubmit={handleEmailAuth} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider ml-1">Correo Electrónico</label>
                      <input 
                        type="email" 
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="tu@negocio.com"
                        className="w-full bg-gray-50 border-2 border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:border-blue-500 outline-none transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider ml-1">Contraseña</label>
                      <input 
                        type="password" 
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-gray-50 border-2 border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:border-blue-500 outline-none transition-all"
                        required
                      />
                    </div>
                    <button 
                      type="submit"
                      disabled={isAuthLoading}
                      className="w-full bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-200 active:translate-y-1 transition-all disabled:opacity-50"
                    >
                      {isAuthLoading ? 'CONECTANDO...' : 'CONECTAR Y SINCRONIZAR'}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 bg-green-50 p-4 rounded-2xl border-2 border-green-200">
                    <CheckCircle2 className="text-green-600" size={24} />
                    <div className="min-w-0">
                      <p className="text-[10px] font-black text-green-700 uppercase tracking-wider">Conectado como</p>
                      <p className="text-sm font-bold text-gray-800 truncate">{fbUser.email}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      migrateToCloud();
                      setShowCloudModal(false);
                    }}
                    disabled={isSyncing}
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    <Upload size={16} /> SINCRONIZAR DATOS AHORA
                  </button>
                  <button 
                    onClick={() => {
                      handleLogoutCloud();
                      setShowCloudModal(false);
                    }}
                    className="w-full text-red-500 text-xs font-black uppercase tracking-wider py-2 hover:bg-red-50 rounded-lg transition-all"
                  >
                    Cerrar Sesión Cloud
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. BARRA DE NAVEGACIÓN (ESTILO SEMÁFORO) */}
      <nav className="bg-red-700 sticky top-0 z-50 shadow-2xl border-b-4 border-red-800">
        {isDemoMode && (
          <div className="bg-yellow-400 py-1.5 px-4 text-center font-black text-[10px] uppercase tracking-[0.2em] text-red-700 flex items-center justify-center gap-4 border-b-2 border-red-800">
            <Zap size={12} className="animate-pulse" />
            SISTEMA EN MODO DEMO - Y.G
            {(() => {
              const start = localStorage.getItem('yg_demo_start_date');
              if (!start) return null;
              const diffDays = Math.floor(Math.abs(new Date().getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24));
              const remaining = Math.max(0, 3650 - diffDays);
              return <span className="bg-red-700 text-white px-2 py-0.5 rounded-md ml-2">{remaining} DÍAS RESTANTES</span>;
            })()}
            <button 
              onClick={() => window.open('https://wa.me/18298925070', '_blank')}
              className="ml-4 bg-red-700 text-white px-3 py-0.5 rounded-full hover:bg-red-600 transition-colors flex items-center gap-1"
            >
              <Users size={10} /> CONTACTAR VENTAS
            </button>
          </div>
        )}
        <div className="w-full max-w-[1800px] mx-auto px-2 sm:px-4 lg:px-6 py-2 flex justify-between items-center gap-2 overflow-visible">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="xl:hidden p-2 text-white hover:bg-red-800 rounded-xl transition-colors shrink-0"
              title="Abrir Menú"
            >
              <Menu size={24} />
            </button>
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="bg-yellow-400 p-2 rounded-xl shadow-lg rotate-3 hidden sm:block shrink-0">
                <ShoppingCart className="text-red-700" size={24} />
              </div>
              <h1 className="text-lg sm:text-2xl xl:text-3xl font-black text-white tracking-tighter italic mr-1 sm:mr-3 shrink-0">Y.G</h1>

              {currentView !== 'ventas' && (
                <button
                  onClick={() => {
                    setCurrentView('ventas');
                    setProductMode('nuevo');
                    setSelectedFinancingId(null);
                    setEditingCustomer(null);
                  }}
                  className="flex items-center gap-1.5 bg-yellow-400 hover:bg-yellow-300 text-red-800 font-black text-xs px-3 py-1.5 rounded-xl shadow-md border-2 border-red-800 transition-all hover:scale-105 active:scale-95 shrink-0 cursor-pointer"
                  title="Devolverse a Ventas"
                >
                  <ArrowLeft size={16} className="shrink-0 stroke-[3]" />
                  <span className="uppercase tracking-tight font-black hidden sm:inline">VOLVER A VENTAS</span>
                  <span className="uppercase tracking-tight font-black sm:hidden">VOLVER</span>
                </button>
              )}
            </div>
            
            <div className="hidden xl:flex items-center gap-1 xl:gap-2">
              {[
                { id: 'ventas', label: t.navVentas, icon: ShoppingCart },
                { id: 'cotizaciones', label: t.navCotizaciones, icon: FileText },
                { id: 'inventario', label: t.navInventario, icon: ClipboardList, p: 'canManageInventory' },
                { id: 'productos', label: t.navProductos, icon: Tag, p: 'canManageProducts' },
                { id: 'clientes', label: t.navClientes, icon: Users, p: 'canManageCustomers' },
                { id: 'financiamiento', label: t.navFinanzas, icon: CreditCard, p: 'canViewFinances' },
                { id: 'corte', label: t.navCorte, icon: Calculator, p: 'canPerformCorte' },
                { id: 'config', label: t.navConfig, icon: Settings, p: 'canManageSettings' },
              ].filter(tab => !tab.p || currentUser?.role === 'admin' || (currentUser?.permissions as any)?.[tab.p]).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setCurrentView(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl font-black transition-all ${
                    currentView === tab.id 
                    ? 'bg-yellow-400 text-red-700 shadow-[0_4px_0_0_rgba(185,28,28,1)] -translate-y-0.5' 
                    : 'text-red-100 hover:bg-red-600'
                  }`}
                >
                  <tab.icon size={15} className="shrink-0" />
                  <span className="text-xs">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div className="hidden lg:block text-right">
              <p className="text-[9px] font-black text-red-300 uppercase tracking-widest leading-none">{t.currentUser}</p>
              <p className="text-xs font-black text-white hover:text-yellow-400 cursor-pointer transition-colors uppercase italic truncate max-w-[120px]" onClick={handleSwitchUser}>{currentUser?.name || 'Administrador'}</p>
            </div>
            
            <div className="flex gap-1.5 sm:gap-2">
              <button 
                onClick={handleSwitchUser}
                className="w-9 h-9 sm:w-10 sm:h-10 bg-blue-500 rounded-xl flex items-center justify-center shadow-lg border-2 border-red-800 hover:bg-blue-400 transition-all group"
                title={t.switchUser}
              >
                <Users className="text-white group-hover:scale-110 transition-transform" size={18} />
              </button>
              <button 
                onClick={handleLogout}
                className="w-9 h-9 sm:w-10 sm:h-10 bg-yellow-400 rounded-xl flex items-center justify-center shadow-lg border-2 border-red-800 hover:bg-yellow-300 transition-all group"
                title={t.logout}
              >
                <LogOut className="text-red-700 group-hover:scale-110 transition-transform" size={18} />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer Navigation */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-red-900/60 backdrop-blur-sm z-[100] xl:hidden"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-[280px] bg-red-700 z-[101] shadow-2xl xl:hidden flex flex-col border-r-4 border-red-800"
            >
              <div className="p-6 bg-red-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-yellow-400 p-2 rounded-xl shadow-lg rotate-3">
                    <ShoppingCart className="text-red-700" size={24} />
                  </div>
                  <h2 className="text-xl font-black text-white tracking-tighter italic">Y.G <span className="text-yellow-400 uppercase">Menú</span></h2>
                </div>
                <button 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 text-red-300 hover:text-white"
                >
                  <X size={24} />
                </button>
              </div>

              {currentView !== 'ventas' && (
                <div className="px-4 pt-3 pb-1">
                  <button
                    onClick={() => {
                      setCurrentView('ventas');
                      setProductMode('nuevo');
                      setSelectedFinancingId(null);
                      setEditingCustomer(null);
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-red-800 py-3 rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg border-2 border-red-800 transition-transform active:scale-95"
                  >
                    <ArrowLeft size={20} className="stroke-[3]" />
                    <span>VOLVER A VENTAS</span>
                  </button>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-4 space-y-2 no-scrollbar">
                {[
                  { id: 'ventas', label: t.navVentas, icon: ShoppingCart },
                  { id: 'cotizaciones', label: t.navCotizaciones, icon: FileText },
                  { id: 'inventario', label: t.navInventario, icon: ClipboardList, p: 'canManageInventory' },
                  { id: 'productos', label: t.navProductos, icon: Tag, p: 'canManageProducts' },
                  { id: 'clientes', label: t.navClientes, icon: Users, p: 'canManageCustomers' },
                  { id: 'financiamiento', label: t.navFinanzas, icon: CreditCard, p: 'canViewFinances' },
                  { id: 'corte', label: t.navCorte, icon: Calculator, p: 'canPerformCorte' },
                  { id: 'config', label: t.navConfig, icon: Settings, p: 'canManageSettings' },
                ].filter(tab => !tab.p || currentUser?.role === 'admin' || (currentUser?.permissions as any)?.[tab.p]).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setCurrentView(tab.id as any);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl font-black transition-all ${
                      currentView === tab.id 
                      ? 'bg-yellow-400 text-red-700 shadow-lg' 
                      : 'text-red-100 hover:bg-red-650'
                    }`}
                  >
                    <tab.icon size={24} />
                    <span className="text-lg tracking-tight uppercase italic">{tab.label}</span>
                  </button>
                ))}

                {/* Selector de Idiomas en Menú Móvil */}
                <div className="pt-4 border-t border-red-600/60 mt-4">
                  <p className="text-[10px] font-black text-red-200 uppercase tracking-widest px-2 mb-2 flex items-center gap-1.5">
                    <Globe size={14} /> {t.language}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {LANGUAGES.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => handleSetLanguage(lang.code)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl font-black text-xs transition-all ${
                          currentLanguage === lang.code
                            ? 'bg-yellow-400 text-red-800 shadow-md font-black'
                            : 'bg-red-800/80 text-red-100 hover:bg-red-800'
                        }`}
                      >
                        <span className="text-base">{lang.flag}</span>
                        <span className="truncate">{lang.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-red-600/50 bg-red-800/20">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-black text-xs">
                    {currentUser?.name[0].toUpperCase() || 'A'}
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-red-300 uppercase tracking-widest leading-none">Usuario</p>
                    <p className="text-sm font-black text-white italic">{currentUser?.name || 'Administrador'}</p>
                  </div>
                </div>
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 bg-yellow-400 text-red-700 py-3 rounded-xl font-black text-sm uppercase tracking-widest shadow-md hover:bg-yellow-300 transition-all"
                >
                  <LogOut size={18} /> CERRAR SESIÓN
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {globalMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[2000] w-full max-w-md px-4"
          >
            <div className={`p-4 rounded-2xl shadow-2xl border-2 flex items-center gap-3 ${
              globalMessage.type === 'error' ? 'bg-red-600 border-red-400 text-white' :
              globalMessage.type === 'success' ? 'bg-green-600 border-green-400 text-white' :
              'bg-blue-600 border-blue-400 text-white'
            }`}>
              {globalMessage.type === 'error' ? <AlertTriangle size={24} /> :
               globalMessage.type === 'success' ? <CheckCircle size={24} /> :
               <AlertCircle size={24} />}
              <span className="font-black uppercase tracking-tight">{globalMessage.text}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[1900] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-3xl p-8 max-w-sm w-full border-4 border-yellow-400 shadow-2xl"
            >
              <div className="bg-red-100 w-16 h-16 rounded-2xl flex items-center justify-center text-red-600 mb-6">
                <AlertCircle size={40} />
              </div>
              <h3 className="text-2xl font-black text-gray-800 mb-4 uppercase leading-tight">Confirmación</h3>
              <p className="text-gray-600 font-bold mb-8">{confirmDialog.text}</p>
              <div className="flex gap-4">
                <button
                  onClick={() => setConfirmDialog(null)}
                  className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-black transition-colors"
                >
                  CANCELAR
                </button>
                <button
                  onClick={() => {
                    confirmDialog.onConfirm();
                    setConfirmDialog(null);
                  }}
                  className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-black transition-colors shadow-[0_4px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none"
                >
                  CONFIRMAR
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="w-full max-w-[1800px] mx-auto px-2 sm:px-4 lg:px-6 py-2 overflow-x-hidden">
        <AnimatePresence mode="wait">
          {currentView === 'ventas' ? (
            <motion.div
              key="ventas-view"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full"
            >
              {/* 5. PUNTO DE VENTA (ESTILO SEMÁFORO) */}
              <div className="w-full bg-white rounded-2xl sm:rounded-[2.5rem] shadow-2xl overflow-hidden border-2 sm:border-4 border-yellow-400 flex flex-col lg:flex-row lg:h-[calc(100vh-80px)] lg:min-h-[500px] lg:max-h-[900px]">
                
                {/* Lista de Productos */}
                <div className="flex-1 p-3 sm:p-4 lg:p-5 bg-green-50/50 flex flex-col overflow-hidden lg:h-full min-w-0">
                  <div className="flex flex-col md:flex-row gap-4 mb-4">
                    <div className="flex-1 relative">
                      <div className="flex items-center bg-white p-4 rounded-2xl shadow-inner border-2 border-yellow-200 focus-within:border-yellow-400 transition-colors">
                        <Search className="text-yellow-500 mr-3" />
                        <div className="absolute right-12 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1 text-gray-300 pointer-events-none">
                          <Barcode size={16} />
                          <span className="text-[10px] font-black uppercase tracking-tighter">{t.scannerActive}</span>
                        </div>
                        <input 
                          ref={ventasSearchRef}
                          type="text" 
                          value={searchTerm}
                          onFocus={() => setIsSearchFocused(true)}
                          onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSearchTerm(val);
                            setVentasDisplayMode('search'); 
                            setSelectedIndex(0);
                            
                            const trimmedVal = val.trim();
                            // Auto-add without Enter only for full 8+ digit barcodes so short codes/names can be searched normally
                            if (trimmedVal.length >= 8) {
                              const exactMatch = productsList.find(p => (p.barcode || '').toString().trim() === trimmedVal || String(p.id) === trimmedVal);
                              if (exactMatch) {
                                triggerSingleScanAdd(exactMatch, t.productAddedMsg);
                                setSearchTerm('');
                              }
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowDown') {
                              e.preventDefault();
                              setSelectedIndex(prev => (prev + 1) % (filteredProducts.length || 1));
                            } else if (e.key === 'ArrowUp') {
                              e.preventDefault();
                              setSelectedIndex(prev => (prev - 1 + (filteredProducts.length || 1)) % (filteredProducts.length || 1));
                            } else if (e.key === 'Enter') {
                              e.preventDefault();
                              const trimmed = searchTerm.trim();
                              if (!trimmed) return;

                              // Búsqueda directa por código de barras para mayor rapidez con escáner
                              const exactMatch = productsList.find(p => (p.barcode || '').toString().trim() === trimmed || String(p.id) === trimmed);
                              if (exactMatch) {
                                triggerSingleScanAdd(exactMatch, t.productAddedMsg);
                                setSearchTerm('');
                                setSelectedIndex(0);
                                return;
                              }

                              if (filteredProducts[selectedIndex]) {
                                triggerSingleScanAdd(filteredProducts[selectedIndex], t.productAddedMsg);
                                setSearchTerm('');
                                setSelectedIndex(0);
                              }
                            } else if (e.key === 'Escape') {
                              setSearchTerm('');
                              setVentasDisplayMode('quick');
                            }
                          }}
                          placeholder={t.searchPlaceholder}
                          className="w-full outline-none bg-transparent font-bold text-lg placeholder:text-gray-300" 
                        />
                        {searchTerm && (
                          <button onClick={() => { setSearchTerm(''); setVentasDisplayMode('quick'); }} className="text-gray-300 hover:text-gray-500">
                            <X size={20} />
                          </button>
                        )}
                      </div>

                      {/* Autocomplete Suggestions */}
                      <AnimatePresence>
                        {isSearchFocused && searchTerm.trim() && filteredProducts.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border-2 border-yellow-400 z-[60] overflow-hidden max-h-[280px] overflow-y-auto custom-scrollbar"
                          >
                            {filteredProducts.slice(0, 25).map((product, index) => (
                              <button
                                key={String(product.id)}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  triggerSingleScanAdd(product);
                                  setSearchTerm('');
                                }}
                                onMouseEnter={() => setSelectedIndex(index)}
                                className={`w-full px-3 py-2.5 flex items-center gap-3 transition-colors text-left border-b border-gray-50 last:border-0 ${
                                  selectedIndex === index ? 'bg-yellow-50 border-l-4 border-l-yellow-400' : ''
                                }`}
                              >
                                <div className="w-10 h-10 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                                  {product.image ? (
                                    <img src={product.image} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                                      <ImageIcon size={18} />
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex justify-between items-start gap-2">
                                    <p className="font-black text-gray-800 uppercase text-xs truncate flex items-center gap-1.5">
                                      {product.isPromo && (
                                        <span className="bg-orange-500 text-white text-[8px] font-black px-1.5 py-0.5 rounded uppercase shrink-0">PROMO</span>
                                      )}
                                      <span className="truncate">{product.isPromo ? product.title : product.name}</span>
                                    </p>
                                    <p className={`font-black ml-2 shrink-0 ${product.isPromo ? 'text-orange-600' : 'text-green-600'}`}>
                                      ${(Number(product.price) || 0).toFixed(2)}
                                    </p>
                                  </div>
                                  <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 uppercase tracking-tighter">
                                    <span>{product.isPromo ? (product.endDate ? `Vence: ${product.endDate}` : 'Oferta Activa') : `${t.stock}: ${product.stock}`}</span>
                                    <span>{product.barcode || product.id}</span>
                                  </div>
                                </div>
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                    
                    <div className="flex flex-wrap bg-white p-1 rounded-2xl border-2 border-yellow-200 shadow-sm gap-1">
                      <button 
                        onClick={() => {
                          setQuickChargeForm({
                            amount: '',
                            concept: t.directChargeFreeAmount,
                            paymentMethod: 'efectivo',
                            receivedAmount: '',
                            reference: '',
                            bank: 'Banco Popular',
                            printTicket: true
                          });
                          setShowQuickChargeDialog(true);
                        }}
                        className="px-3 sm:px-4 py-2 rounded-xl font-black transition-all flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm active:scale-95 cursor-pointer text-xs sm:text-sm"
                        title={`${t.btnQuickCharge} (F4)`}
                      >
                        <Banknote size={18} className="animate-pulse" />
                        <span className="tracking-tight">{t.btnQuickCharge}</span>
                        <span className="hidden xl:inline text-[9px] bg-emerald-800/80 px-1.5 py-0.5 rounded text-emerald-100 font-mono">F4</span>
                      </button>
                      <button 
                        onClick={() => setVentasDisplayMode('search')}
                        className={`px-3 sm:px-4 py-2 rounded-xl font-black transition-all flex items-center gap-1.5 text-xs sm:text-sm ${ventasDisplayMode === 'search' ? 'bg-yellow-400 text-red-700 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                      >
                        <Search size={18} /> {t.btnSearch}
                      </button>
                      <button 
                        onClick={() => setVentasDisplayMode('quick')}
                        className={`px-3 sm:px-4 py-2 rounded-xl font-black transition-all flex items-center gap-1.5 text-xs sm:text-sm ${ventasDisplayMode === 'quick' ? 'bg-yellow-400 text-red-700 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                      >
                        <LayoutGrid size={18} /> {t.btnQuick}
                      </button>
                      <button 
                        onClick={() => setShowCommonProductDialog(true)}
                        className="px-3 sm:px-4 py-2 rounded-xl font-black transition-all flex items-center gap-1.5 text-xs sm:text-sm text-gray-400 hover:text-red-600 hover:bg-red-50"
                      >
                        <FilePlus size={18} /> {t.btnCommonProduct}
                      </button>
                      <button 
                        onClick={handleOpenDrawer}
                        className="px-3 sm:px-4 py-2 rounded-xl font-black transition-all flex items-center gap-1.5 text-xs sm:text-sm text-gray-400 hover:text-green-600 hover:bg-green-50"
                        title={`${t.btnDrawer} (F12)`}
                      >
                        <Archive size={18} /> {t.btnDrawer}
                      </button>
                    </div>
                  </div>

                  {/* Barra de Filtro de Departamentos siempre visible */}
                  <div className="flex items-center gap-1.5 mb-4 overflow-x-auto pb-1.5 custom-scrollbar shrink-0">
                    <div className="flex items-center gap-1.5 bg-yellow-400/90 text-red-800 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider shrink-0 shadow-xs">
                      <LayoutGrid size={14} />
                      <span>{t.departmentsFilterTitle}</span>
                    </div>
                    {availableDepartments.map(dept => {
                      const isSelected = selectedDeptFilter.toLowerCase().trim() === dept.toLowerCase().trim();
                      const isPromoDept = dept === 'Promociones';
                      const count = dept === 'Todos'
                        ? productsList.length + activePromotionsForSale.length
                        : isPromoDept
                          ? activePromotionsForSale.length
                          : productsList.filter(p => getProductDepartment(p).toLowerCase() === dept.toLowerCase().trim()).length;
                      const deptLabel = dept === 'Todos' ? t.allFilter : dept;
                      return (
                        <button
                          key={dept}
                          onClick={() => setSelectedDeptFilter(dept)}
                          className={`px-3.5 py-2 rounded-xl font-black text-[11px] tracking-tight whitespace-nowrap transition-all uppercase flex items-center gap-2 shrink-0 ${
                            isSelected 
                              ? (isPromoDept ? 'bg-orange-500 text-white shadow-md shadow-orange-200 border-2 border-orange-500 scale-[1.02]' : 'bg-red-600 text-white shadow-md shadow-red-200 border-2 border-red-600 scale-[1.02]')
                              : (isPromoDept ? 'bg-orange-50 text-orange-700 hover:bg-orange-100 border-2 border-orange-300' : 'bg-white text-gray-700 hover:bg-yellow-50 hover:text-red-700 border-2 border-gray-100 hover:border-yellow-300')
                          }`}
                        >
                          {isPromoDept && <Star size={12} className="shrink-0" />}
                          <span>{deptLabel}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                            isSelected ? (isPromoDept ? 'bg-white text-orange-600' : 'bg-white text-red-600') : (isPromoDept ? 'bg-orange-200/70 text-orange-800' : 'bg-gray-100 text-gray-500')
                          }`}>
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  
                  <div className="flex-1 overflow-y-auto pr-1 sm:pr-2 custom-scrollbar">
                    {(() => {
                      const renderPosCard = (product: any, idx?: number) => {
                        const isPromo = Boolean(product.isPromo);
                        const deptName = isPromo ? 'PROMO' : getProductDepartment(product);
                        const isSelectedInSearch = ventasDisplayMode === 'search' && selectedIndex === idx;
                        const promoPrice = Number(product.price) || 0;
                        const regularPrice = Number(product.regularPrice) || 0;
                        return (
                          <div 
                            key={String(product.id)}
                            onClick={() => {
                              triggerSingleScanAdd(product);
                              setSearchTerm('');
                            }}
                            className={`pos-product-card min-w-0 w-full max-w-[220px] rounded-xl shadow-xs border transition-all group overflow-hidden cursor-pointer flex flex-col hover:shadow-md ${
                              isSelectedInSearch
                              ? 'border-yellow-400 shadow-lg ring-2 ring-yellow-200 scale-[1.01] bg-white'
                              : isPromo
                                ? 'bg-orange-50/40 border-orange-300 hover:border-orange-500'
                                : 'bg-white border-gray-200/90 hover:border-yellow-400'
                            }`}
                          >
                            <div className="pos-product-card-img w-full h-24 sm:h-28 max-h-28 shrink-0 bg-gray-50 relative overflow-hidden">
                              {product.image ? (
                                <img src={product.image} alt={product.name} className="w-full h-full max-h-28 object-cover block transition-transform group-hover:scale-105" referrerPolicy="no-referrer" />
                              ) : (
                                <div className={`w-full h-full flex flex-col items-center justify-center ${isPromo ? 'bg-orange-100 text-orange-400' : 'text-gray-300 bg-gray-50'}`}>
                                  {isPromo ? <Star size={28} strokeWidth={1.75} /> : <ImageIcon size={28} strokeWidth={1.5} />}
                                </div>
                              )}
                              
                              {/* Etiqueta de Departamento Asignado o PROMO */}
                              <div className="absolute top-1.5 left-1.5 max-w-[80%]">
                                <span className={`text-[8px] sm:text-[9px] font-black px-1.5 py-0.5 rounded shadow-xs uppercase tracking-tight truncate block ${
                                  isPromo ? 'bg-orange-500 text-white' : 'bg-yellow-400 text-red-800'
                                }`}>
                                  {deptName}
                                </span>
                              </div>

                              {/* Alerta de Stock Bajo */}
                              <div className="absolute top-1.5 right-1.5 flex flex-col gap-1">
                                {!isPromo && product.stock <= product.minStock && product.useInventory && (
                                  <div className="bg-red-500 text-white p-1 rounded shadow-md" title={t.attentionLowStock}>
                                    <AlertTriangle size={12} />
                                  </div>
                                )}
                              </div>

                              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="text-white text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                                  <Plus size={12} /> {t.addProductHover}
                                </span>
                              </div>
                            </div>

                            <div className={`p-1.5 sm:p-2 flex flex-col flex-1 justify-between min-w-0 ${isPromo ? 'bg-orange-50/40' : 'bg-white'}`}>
                              <div className="min-w-0">
                                <h4 className="font-black text-gray-800 text-[10px] sm:text-[11px] leading-tight truncate uppercase tracking-tight" title={isPromo ? product.title : (product.name || product.description)}>
                                  {isPromo ? product.title : (product.name || product.description)}
                                </h4>
                                {isPromo ? (
                                  <p className="text-[8px] text-orange-600 font-bold truncate">
                                    {Array.isArray(product.promoProducts) && product.promoProducts.length > 0
                                      ? `${product.promoProducts.length} prod. incl.`
                                      : (product.description || 'Promoción')}
                                  </p>
                                ) : (
                                  product.barcode && (
                                    <p className="text-[8px] text-gray-400 font-mono truncate">{product.barcode}</p>
                                  )
                                )}
                              </div>
                              <div className="flex justify-between items-end gap-1 mt-1 pt-1 border-t border-gray-100">
                                <div className="flex flex-col leading-none">
                                  {isPromo && regularPrice > promoPrice && promoPrice > 0 && (
                                    <span className="text-[8px] text-gray-400 line-through font-bold">${regularPrice.toFixed(2)}</span>
                                  )}
                                  <span className={`text-sm sm:text-base font-black ${isPromo ? (promoPrice > 0 ? 'text-orange-600' : 'text-red-500') : 'text-green-600'}`}>
                                    {isPromo && promoPrice <= 0 ? 'SIN PRECIO' : `$${promoPrice.toFixed(2)}`}
                                  </span>
                                </div>
                                <div className="text-right">
                                  {isPromo ? (
                                    <p className="text-[8px] sm:text-[9px] font-black uppercase leading-none text-orange-500">
                                      OFERTA
                                    </p>
                                  ) : (
                                    <p className={`text-[8px] sm:text-[9px] font-black uppercase leading-none ${product.stock > product.minStock ? 'text-gray-400' : 'text-red-500'}`}>
                                      {product.stock} {product.unit || t.unitUnd}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      };

                      // Si el usuario escribió un término de búsqueda:
                      if (searchTerm.trim()) {
                        if (filteredProducts.length === 0) {
                          return (
                            <div className="py-20 flex flex-col items-center justify-center text-gray-400 opacity-60">
                              <Search size={54} className="mb-3 text-yellow-500" />
                              <p className="font-black text-base uppercase">{t.noProductsFoundFor} "{searchTerm}"</p>
                              {selectedDeptFilter !== 'Todos' && (
                                <button 
                                  onClick={() => setSelectedDeptFilter('Todos')}
                                  className="mt-3 text-xs font-black text-red-600 bg-red-50 px-3 py-1.5 rounded-xl uppercase tracking-wider hover:bg-red-100 transition-colors"
                                >
                                  {t.searchInAllDepts}
                                </button>
                              )}
                            </div>
                          );
                        }
                        return (
                          <div className="pos-product-grid grid w-full grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8 gap-1.5 pb-4 auto-rows-max">
                            {filteredProducts.map((p, idx) => renderPosCard(p, idx))}
                          </div>
                        );
                      }

                      // Si se seleccionó un departamento específico (distinto a "Todos"):
                      if (selectedDeptFilter !== 'Todos') {
                        const isPromoView = selectedDeptFilter === 'Promociones';
                        const deptProducts = isPromoView
                          ? activePromotionsForSale
                          : productsList.filter(p => getProductDepartment(p).toLowerCase() === selectedDeptFilter.toLowerCase().trim());
                        if (deptProducts.length === 0) {
                          return (
                            <div className="py-16 flex flex-col items-center justify-center text-gray-400 opacity-60">
                              <LayoutGrid size={54} className="mb-3 text-yellow-500" />
                              <p className="font-black text-base uppercase">{t.noProductsInDept} "{selectedDeptFilter}"</p>
                              <button 
                                onClick={() => setSelectedDeptFilter('Todos')}
                                className="mt-3 text-xs font-black text-red-600 bg-red-50 px-4 py-2 rounded-xl uppercase tracking-wider hover:bg-red-100 transition-colors"
                              >
                                {t.viewAllDepartmentsBtn}
                              </button>
                            </div>
                          );
                        }
                        return (
                          <div className="space-y-3 pb-4">
                            <div className={`flex items-center justify-between px-3 py-2 rounded-xl border ${isPromoView ? 'bg-orange-50 border-orange-200' : 'bg-yellow-50 border-yellow-200'}`}>
                              <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg uppercase ${isPromoView ? 'bg-orange-500 text-white' : 'bg-yellow-400 text-red-800'}`}>
                                  {isPromoView ? 'OFERTAS ACTIVAS' : t.departmentLabel}
                                </span>
                                <h4 className="font-black text-gray-800 text-sm uppercase">{selectedDeptFilter}</h4>
                                <span className={`bg-white text-[10px] font-black px-2 py-0.5 rounded-full border ${isPromoView ? 'text-orange-600 border-orange-200' : 'text-red-600 border-yellow-200'}`}>
                                  {deptProducts.length} {deptProducts.length === 1 ? t.productCountSingular : t.productCountPlural}
                                </span>
                              </div>
                              <button
                                onClick={() => setSelectedDeptFilter('Todos')}
                                className="text-[10px] font-black text-red-600 hover:text-red-700 bg-white border border-red-200 px-2.5 py-1 rounded-lg uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1 hover:bg-red-50"
                              >
                                <ArrowLeft size={12} />
                                <span>{t.viewAllDepts}</span>
                              </button>
                            </div>
                            <div className="pos-product-grid grid w-full grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8 gap-1.5 auto-rows-max">
                              {deptProducts.map((p) => renderPosCard(p))}
                            </div>
                          </div>
                        );
                      }

                      // Si está en 'Todos': mostrar primero Promociones Activas y luego los productos dentro de sus departamentos
                      const activeDepts = availableDepartments.filter(d => d !== 'Todos' && d !== 'Promociones');
                      const hasAnyProducts = productsList.length > 0 || activePromotionsForSale.length > 0;

                      if (!hasAnyProducts) {
                        return (
                          <div className="py-20 flex flex-col items-center justify-center text-gray-400 opacity-60">
                            <LayoutGrid size={54} className="mb-3 text-yellow-500" />
                            <p className="font-black text-base uppercase">{t.noProductsInSystem}</p>
                          </div>
                        );
                      }

                      return (
                        <div className="space-y-6 pb-6">
                          {activePromotionsForSale.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between bg-gradient-to-r from-orange-50 to-yellow-50 border border-orange-200 px-3 py-2 rounded-xl shadow-xs">
                                <div className="flex items-center gap-2">
                                  <div className="bg-orange-500 text-white p-1 rounded-lg">
                                    <Star size={14} />
                                  </div>
                                  <h4 className="font-black text-orange-800 text-xs uppercase tracking-wider">Promociones Activas</h4>
                                  <span className="bg-white text-orange-600 text-[10px] font-black px-2 py-0.5 rounded-full border border-orange-200">
                                    {activePromotionsForSale.length} {activePromotionsForSale.length === 1 ? 'oferta' : 'ofertas'}
                                  </span>
                                </div>
                                <button
                                  onClick={() => setSelectedDeptFilter('Promociones')}
                                  className="text-[10px] font-black text-orange-600 hover:text-orange-700 uppercase tracking-wider flex items-center gap-1 hover:underline cursor-pointer"
                                >
                                  Ver solo Promociones →
                                </button>
                              </div>
                              <div className="pos-product-grid grid w-full grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8 gap-1.5 auto-rows-max">
                                {activePromotionsForSale.map(promoItem => renderPosCard(promoItem))}
                              </div>
                            </div>
                          )}

                          {activeDepts.map(dept => {
                            const deptProducts = productsList.filter(p => getProductDepartment(p).toLowerCase() === dept.toLowerCase().trim());
                            if (deptProducts.length === 0) return null;
                            return (
                              <div key={dept} className="space-y-2">
                                <div className="flex items-center justify-between bg-white border border-yellow-200 px-3 py-2 rounded-xl shadow-xs">
                                  <div className="flex items-center gap-2">
                                    <div className="bg-yellow-400 text-red-800 p-1 rounded-lg">
                                      <LayoutGrid size={14} />
                                    </div>
                                    <h4 className="font-black text-gray-800 text-xs uppercase tracking-wider">{dept}</h4>
                                    <span className="bg-red-50 text-red-700 text-[10px] font-black px-2 py-0.5 rounded-full border border-red-100">
                                      {deptProducts.length} {deptProducts.length === 1 ? t.productCountSingular : t.productCountPlural}
                                    </span>
                                  </div>
                                  <button 
                                    onClick={() => setSelectedDeptFilter(dept)}
                                    className="text-[10px] font-black text-red-600 hover:text-red-700 uppercase tracking-wider flex items-center gap-1 hover:underline cursor-pointer"
                                  >
                                    {t.filterOnlyDept} {dept} →
                                  </button>
                                </div>
                                <div className="pos-product-grid grid w-full grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8 gap-1.5 auto-rows-max">
                                  {deptProducts.map(p => renderPosCard(p))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Resumen de Pago */}
                <div className="w-full lg:w-[350px] xl:w-[400px] 2xl:w-[450px] p-4 lg:p-6 bg-red-600 text-white flex flex-col relative shrink-0">
                  <div className="flex-1 overflow-y-auto custom-scrollbar">
                    <h3 className="text-3xl font-black mb-6 flex items-center gap-3">
                      <ShoppingCart size={32} /> {t.invoiceTitle}
                    </h3>

                    {/* Selector de Cliente para Facturación */}
                    <div className="mb-6 bg-red-700/40 p-4 rounded-3xl border border-red-400/30">
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-red-100 flex items-center gap-2">
                          <User size={12} /> {t.customerForInvoice}
                        </label>
                      </div>
                      <CustomerSearchSelect 
                        customers={customersList}
                        value={selectedCustomerId}
                        onChange={setSelectedCustomerId}
                        placeholder={t.genericCustomerOption}
                        colorScheme="red"
                        className="mt-1"
                      />
                      {selectedCustomerId && (
                        <div className="mt-2 text-[10px] font-black uppercase text-yellow-300 animate-pulse">
                          {t.invoicingTo} {customersList.find(c => c.id === selectedCustomerId)?.name}
                        </div>
                      )}
                    </div>
                    
                    <div className="space-y-4">
                      {/* Cuentas en Espera */}
                      {openAccounts.length > 0 && (
                        <div className="bg-red-700/30 p-4 rounded-3xl border border-red-500/50 mb-4">
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-red-100 flex items-center gap-2 mb-3">
                            <Clock size={12} /> {t.heldAccountsTitle} ({openAccounts.length})
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {(Array.isArray(openAccounts) ? openAccounts : []).map(account => (
                              <button
                                key={account.id}
                                onClick={() => handleRecallAccount(account)}
                                className={`${account.turnNumber ? 'bg-blue-600 text-white' : 'bg-yellow-400 text-red-700'} px-4 py-2 rounded-xl text-[10px] font-black flex items-center gap-2 shadow-md hover:opacity-90 transition-all group`}
                              >
                                {account.turnNumber && (
                                  <div className="bg-white text-blue-600 px-1.5 py-0.5 rounded-lg text-[9px] font-black">
                                    #{account.turnNumber}
                                  </div>
                                )}
                                <span className="truncate max-w-[100px]">{account.name}</span>
                                <span className="opacity-60">${(Number(account.total) || 0).toFixed(0)}</span>
                                <div className="flex items-center gap-1">
                                  <div 
                                    className="hover:bg-black/10 p-1 rounded-full transition-colors"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (account.turnNumber) {
                                        handlePrintTurnTicket(account);
                                      } else {
                                        promptPreReceiptNote(account);
                                      }
                                    }}
                                    title={account.turnNumber ? t.reprintTurn : t.printPreReceipt}
                                  >
                                    <Printer size={12} className="opacity-70 group-hover:opacity-100" />
                                  </div>
                                  <div 
                                    className="hover:bg-black/10 p-1 rounded-full transition-colors"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteAccount(account.id);
                                    }}
                                    title={t.delete}
                                  >
                                    <X size={12} className="opacity-70 group-hover:opacity-100" />
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <AnimatePresence mode="popLayout">
                        {cart.length === 0 ? (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="text-center py-8 px-4 bg-red-700/50 rounded-3xl border-2 border-dashed border-red-400 flex flex-col items-center"
                          >
                            <Package className="mb-2 opacity-50 text-red-200" size={36} />
                            <p className="font-bold text-red-100 text-sm">{t.cartEmpty}</p>
                            <p className="text-[11px] text-red-200 mt-0.5 mb-4">{t.cartEmptyDesc}</p>
                            <button
                              type="button"
                              onClick={() => {
                                setQuickChargeForm({
                                  amount: '',
                                  concept: t.directChargeFreeAmount,
                                  paymentMethod: 'efectivo',
                                  receivedAmount: '',
                                  reference: '',
                                  bank: 'Banco Popular',
                                  printTicket: true
                                });
                                setShowQuickChargeDialog(true);
                              }}
                              className="bg-yellow-400 hover:bg-yellow-300 text-red-900 px-4 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider shadow-md hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
                            >
                              <Banknote size={16} />
                              <span>⚡ {t.btnQuickCharge}</span>
                            </button>
                          </motion.div>
                        ) : (
                          cart.map(item => {
                            const itemKey = item.cartItemId || item.id;
                            return (
                              <motion.div 
                                key={itemKey}
                                initial={{ x: 20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                exit={{ x: -20, opacity: 0 }}
                                className="flex justify-between items-center bg-red-700/50 p-4 rounded-2xl border border-red-500 group"
                              >
                                <div className="flex-1">
                                  <h5 className="font-black text-sm">{item.name}</h5>
                                  <div className="flex items-center gap-4 mt-1">
                                    {editingQuantityId === itemKey ? (
                                      <div className="flex items-center gap-1">
                                        <input
                                          autoFocus
                                          type="number"
                                          value={tempQuantity}
                                          onChange={(e) => setTempQuantity(e.target.value)}
                                          onBlur={() => updateCartItemQuantity(itemKey, parseFloat(tempQuantity) || item.quantity)}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') updateCartItemQuantity(itemKey, parseFloat(tempQuantity) || item.quantity);
                                            if (e.key === 'Escape') setEditingQuantityId(null);
                                          }}
                                          className="bg-white text-red-700 px-2 py-0.5 rounded-lg font-black text-xs w-16 outline-none"
                                        />
                                        <span className="text-xs font-bold text-red-200">{t.unitsShort}</span>
                                      </div>
                                    ) : (
                                      <button 
                                        onClick={() => {
                                          setEditingQuantityId(itemKey);
                                          setTempQuantity(item.quantity.toString());
                                        }}
                                        className="text-xs font-bold text-red-200 hover:text-white transition-colors flex items-center gap-1"
                                      >
                                        {item.quantity.toString().includes('.') ? item.quantity.toFixed(3) : item.quantity} {t.unitsShort} <Edit2 size={10} />
                                      </button>
                                    )}

                                    <span className="text-red-400">|</span>

                                    {editingPriceId === itemKey ? (
                                      <div className="flex items-center gap-1">
                                        <span className="text-xs font-bold text-red-200">$</span>
                                        <input
                                          autoFocus
                                          type="number"
                                          value={tempPrice}
                                          onChange={(e) => setTempPrice(e.target.value)}
                                          onBlur={() => updateCartItemPrice(itemKey, parseFloat(tempPrice) || item.price)}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') updateCartItemPrice(itemKey, parseFloat(tempPrice) || item.price);
                                            if (e.key === 'Escape') setEditingPriceId(null);
                                          }}
                                          className="bg-white text-red-700 px-2 py-0.5 rounded-lg font-black text-xs w-20 outline-none"
                                        />
                                      </div>
                                    ) : (
                                      <button 
                                        onClick={() => {
                                          if (currentUser?.role === 'admin' || currentUser?.permissions.canEditPrices) {
                                            setEditingPriceId(itemKey);
                                            setTempPrice(item.price.toString());
                                          } else {
                                            showMessage('No tienes permiso para editar precios', 'error');
                                          }
                                        }}
                                        className="text-xs font-bold text-red-200 hover:text-white transition-colors flex items-center gap-1"
                                      >
                                        ${item.price.toFixed(2)} {(currentUser?.role === 'admin' || currentUser?.permissions.canEditPrices) && <Edit2 size={10} />}
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="font-black text-yellow-300">
                                    ${(item.price * item.quantity).toFixed(2)}
                                  </span>
                                  <button 
                                    onClick={() => removeFromCart(itemKey)}
                                    className="p-2 hover:bg-red-500 rounded-xl transition-colors text-red-300 hover:text-white"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </motion.div>
                            );
                          })
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="mt-8 pt-8 border-t-4 border-red-700">
                      <div className="space-y-2 mb-6">
                        <div className="flex items-center justify-between mb-2 bg-red-700/30 p-3 rounded-2xl border border-red-500/50">
                          <span className="text-xs font-black uppercase tracking-widest text-red-200">
                            {currentLanguage === 'en'
                              ? `Apply ${taxName} (${taxRate}%)`
                              : currentLanguage === 'fr'
                                ? `Appliquer ${taxName} (${taxRate}%)`
                                : `Aplicar ${taxName} (${taxRate}%)`}
                          </span>
                          <button 
                            onClick={() => setUseItbis(!useItbis)}
                            className={`w-12 h-6 rounded-full transition-colors relative ${useItbis ? 'bg-green-500' : 'bg-red-900'}`}
                          >
                            <motion.div 
                              animate={{ x: useItbis ? 24 : 4 }}
                              className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm"
                            />
                          </button>
                        </div>

                        <div className="flex items-center justify-between mb-4 bg-red-700/30 p-3 rounded-2xl border border-red-500/50">
                          <span className="text-xs font-black uppercase tracking-widest text-red-200">{t.tipLabel}</span>
                          <div className="flex items-center gap-2">
                            <input 
                              type="number"
                              value={tipPercentage || ''}
                              onChange={(e) => setTipPercentage(Math.max(0, parseFloat(e.target.value) || 0))}
                              className="w-16 bg-red-900/50 border border-red-500/50 rounded-lg px-2 py-1 text-white font-bold text-right outline-none focus:border-yellow-400"
                              placeholder="0"
                            />
                            <span className="text-red-200 font-bold">%</span>
                          </div>
                        </div>

                        <div className="flex justify-between text-red-200 font-bold">
                          <span>{t.subtotalLabel}</span>
                          <span>${subtotalAfterDiscount.toFixed(2)}</span>
                        </div>
                        {useItbis && (
                          <div className="flex justify-between text-red-200 font-bold">
                            <span>{taxName} ({taxRate}%):</span>
                            <span>${itbisAmount.toFixed(2)}</span>
                          </div>
                        )}

                        {customerDiscountAmount > 0 && (
                          <div className="flex justify-between text-green-300 font-black animate-pulse">
                            <span>{t.customerDiscountLabel} ({selectedCustomerData?.discountPercentage}%):</span>
                            <span>-${customerDiscountAmount.toFixed(2)}</span>
                          </div>
                        )}

                        {tipAmount > 0 && (
                          <div className="flex justify-between text-yellow-300 font-bold">
                            <span>{t.tipCalculatedLabel} ({tipPercentage}%):</span>
                            <span>${tipAmount.toFixed(2)}</span>
                          </div>
                        )}
                        
                        <div className="flex justify-between items-center text-2xl lg:text-4xl font-black pt-2 gap-4">
                          <span className="shrink-0">{t.totalLabel}</span>
                          <span className="text-yellow-300 truncate" title={`$${(Number(total) || 0).toFixed(2)}`}>${(Number(total) || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-3 gap-2">
                          <motion.button 
                            whileTap={{ scale: 0.95 }}
                            onClick={handleHoldCart}
                            className={`py-3 rounded-xl font-black text-[10px] uppercase transition-all flex flex-col items-center justify-center gap-1 shadow-lg border-2 ${
                              cart.length === 0 
                              ? 'bg-red-800 text-red-400 opacity-50 cursor-not-allowed border-red-700' 
                              : 'bg-red-700 text-white hover:bg-red-600 border-red-500'
                            }`}
                          >
                            <Clock size={14} /> {t.holdButton}
                          </motion.button>

                          <motion.button 
                            whileTap={{ scale: 0.95 }}
                            onClick={handleGenerateTurn}
                            disabled={cart.length === 0}
                            className={`py-3 rounded-xl font-black text-[10px] uppercase transition-all flex flex-col items-center justify-center gap-1 shadow-lg border-2 ${
                              cart.length === 0 
                              ? 'bg-blue-800 text-blue-400 opacity-50 cursor-not-allowed border-blue-700' 
                              : 'bg-blue-600 text-white hover:bg-blue-500 border-blue-400'
                            }`}
                          >
                            <Ticket size={14} /> {t.turnButton}
                          </motion.button>

                          <motion.button 
                            whileTap={{ scale: 0.95 }}
                            onClick={handleCreateQuotation}
                            disabled={cart.length === 0}
                            className={`py-3 rounded-xl font-black text-[10px] uppercase transition-all flex flex-col items-center justify-center gap-1 shadow-lg border-2 ${
                              cart.length === 0 
                              ? 'bg-orange-800 text-orange-400 opacity-50 cursor-not-allowed border-orange-700' 
                              : 'bg-orange-700 text-white hover:bg-orange-600 border-orange-500'
                            }`}
                          >
                            <FileText size={14} /> {t.quoteButton}
                          </motion.button>
                        </div>

                        <motion.button 
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            if (cart.length > 0) {
                              promptPreReceiptNote({
                                id: Date.now(),
                                name: 'PRE-CUENTA ACTUAL',
                                items: cart,
                                total: total,
                                createdAt: new Date().toISOString()
                              });
                            }
                          }}
                          disabled={cart.length === 0}
                          className={`w-full py-4 rounded-2xl font-black text-xs uppercase transition-all flex items-center justify-center gap-2 shadow-lg border-2 ${
                            cart.length === 0 
                            ? 'bg-gray-800 text-gray-500 opacity-50 cursor-not-allowed border-gray-700' 
                            : 'bg-gray-700 text-white hover:bg-gray-600 border-gray-500'
                          }`}
                        >
                          <Printer size={16} /> {t.printPreReceiptTable}
                        </motion.button>

                        <motion.button 
                          whileTap={{ scale: 0.98 }}
                          onClick={handleCheckout}
                          disabled={cart.length === 0}
                          className={`w-full py-6 rounded-3xl font-black text-2xl shadow-[0_10px_0_0_rgba(21,128,61,1)] transition-all active:translate-y-1 active:shadow-none flex items-center justify-center gap-3 ${
                            cart.length === 0 
                            ? 'bg-gray-400 cursor-not-allowed shadow-none' 
                            : 'bg-green-500 hover:bg-green-400 text-white'
                          }`}
                        >
                          <CreditCard size={28} /> {t.chargeNowButton}
                        </motion.button>

                        <motion.button 
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setCurrentView('ventas_historial')}
                          className="w-full mt-4 bg-white border-4 border-blue-600 text-blue-600 py-6 rounded-3xl font-black text-xl uppercase italic tracking-tighter shadow-[0_10px_0_0_rgba(37,99,235,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-3"
                        >
                          <History size={28} /> {t.dailySalesAndReturns}
                        </motion.button>
                      </div>
                    </div>
                  </div>
                  {/* Success Overlay */}
                  <AnimatePresence>
                    {showSuccess && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-green-500 z-20 flex flex-col items-center justify-center p-8 text-center"
                      >
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', damping: 12 }}
                        >
                          <CheckCircle size={120} className="mb-6" />
                        </motion.div>
                        <h2 className="text-4xl font-black mb-2">{t.saleSuccess}</h2>
                        <p className="text-green-100 font-bold mb-8">{t.printingReceipt}</p>
                        <div className="w-full bg-green-600 p-4 rounded-2xl flex items-center justify-between font-black">
                          <span>{t.changeAmount}</span>
                          <span className="text-yellow-300 text-2xl">$0.00</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Modal Producto Común */}
                  <AnimatePresence>
                    {showCommonProductDialog && (
                      <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          onClick={() => setShowCommonProductDialog(false)}
                          className="absolute inset-0 bg-red-950/80 backdrop-blur-sm"
                        />
                        <motion.div 
                          initial={{ scale: 0.9, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.9, opacity: 0 }}
                          className="bg-white rounded-[2.5rem] border-4 border-yellow-400 p-8 w-full max-w-md relative z-10 shadow-2xl"
                        >
                          <div className="flex justify-between items-center mb-6">
                            <div className="flex items-center gap-3">
                              <div className="bg-red-600 p-3 rounded-2xl text-white">
                                <FilePlus size={24} />
                              </div>
                              <h3 className="text-2xl font-black text-gray-800 tracking-tighter uppercase italic">{t.btnCommonProduct}</h3>
                            </div>
                            <button 
                              onClick={() => setShowCommonProductDialog(false)}
                              className="text-gray-400 hover:text-red-600 transition-colors"
                            >
                              <X size={24} />
                            </button>
                          </div>

                          <div className="space-y-4">
                            <div className="space-y-1">
                              <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t.nameDescription}</label>
                              <input 
                                autoFocus
                                type="text"
                                value={commonProductForm.name || ''}
                                onChange={(e) => setCommonProductForm(prev => ({ ...prev, name: e.target.value }))}
                                placeholder="Ej: Servicios Varios"
                                className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 font-bold text-gray-800 outline-none focus:border-red-500 transition-all"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t.sellPrice}</label>
                                <div className="relative">
                                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-gray-400">$</span>
                                  <input 
                                    type="number"
                                    value={commonProductForm.price || ''}
                                    onChange={(e) => setCommonProductForm(prev => ({ ...prev, price: e.target.value }))}
                                    placeholder="0.00"
                                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 pl-8 font-black text-green-600 outline-none focus:border-red-500 transition-all text-xl"
                                  />
                                </div>
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{t.costOptional}</label>
                                <div className="relative">
                                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-gray-400">$</span>
                                  <input 
                                    type="number"
                                    value={commonProductForm.cost || ''}
                                    onChange={(e) => setCommonProductForm(prev => ({ ...prev, cost: e.target.value }))}
                                    placeholder="0.00"
                                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 pl-8 font-black text-gray-400 outline-none focus:border-red-500 transition-all text-xl"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4 mt-8">
                            <button 
                              type="button"
                              onClick={() => {
                                setCommonProductForm({ name: '', price: '', cost: '' });
                                setShowCommonProductDialog(false);
                              }}
                              className="bg-gray-100 hover:bg-gray-200 text-gray-600 py-5 rounded-2xl font-black text-lg transition-all"
                            >
                              {t.cancel}
                            </button>
                            <button 
                              disabled={!commonProductForm.name || !commonProductForm.price}
                              onClick={() => {
                                const priceNum = parseFloat(commonProductForm.price);
                                const costNum = parseFloat(commonProductForm.cost) || 0;
                                
                                if (isNaN(priceNum) || priceNum < 0) {
                                  showMessage('Precio inválido', 'error');
                                  return;
                                }

                                addToCart({
                                  id: Date.now(), // Generate a temporary unique ID
                                  name: commonProductForm.name,
                                  sellPrice: priceNum,
                                  costPrice: costNum,
                                  stock: 999, // Common products don't have stock limit by default
                                  useInventory: false
                                });

                                setCommonProductForm({ name: '', price: '', cost: '' });
                                setShowCommonProductDialog(false);
                                showMessage(t.productAddedMsg, 'success');
                              }}
                              className={`py-5 rounded-2xl font-black text-lg transition-all shadow-[0_8px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none flex items-center justify-center gap-2 ${
                                !commonProductForm.name || !commonProductForm.price
                                ? 'bg-gray-300 text-gray-500 shadow-none cursor-not-allowed'
                                : 'bg-red-600 text-white hover:bg-red-500'
                              }`}
                            >
                              <Plus size={20} /> {t.addProductHover}
                            </button>
                          </div>
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>

                  {/* Modal de Cobro Rápido / Monto Libre (Sin digitar producto) */}
                  <AnimatePresence>
                    {showQuickChargeDialog && (
                      <div className="fixed inset-0 z-[350] flex items-center justify-center p-3 sm:p-4 overflow-y-auto custom-scrollbar">
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          onClick={() => setShowQuickChargeDialog(false)}
                          className="fixed inset-0 bg-emerald-950/80 backdrop-blur-sm"
                        />
                        <motion.div 
                          initial={{ scale: 0.92, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.92, opacity: 0 }}
                          className="bg-white rounded-[2rem] sm:rounded-[2.5rem] border-4 border-emerald-500 p-5 sm:p-7 w-full max-w-lg relative z-10 shadow-2xl my-auto text-gray-800"
                        >
                          {/* Header */}
                          <div className="flex justify-between items-center mb-5 pb-3 border-b border-gray-100">
                            <div className="flex items-center gap-3">
                              <div className="bg-emerald-600 p-3 rounded-2xl text-white shadow-md shadow-emerald-200">
                                <Banknote size={26} />
                              </div>
                              <div>
                                <h3 className="text-2xl font-black text-gray-900 tracking-tight uppercase italic flex items-center gap-2">
                                  {t.btnQuickCharge}
                                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full not-italic font-bold">{t.withoutProducts}</span>
                                </h3>
                                <p className="text-[11px] font-bold text-gray-500">{t.quickChargeDesc}</p>
                              </div>
                            </div>
                            <button 
                              onClick={() => setShowQuickChargeDialog(false)}
                              className="text-gray-400 hover:text-red-600 p-1.5 rounded-xl hover:bg-gray-100 transition-colors"
                            >
                              <X size={22} />
                            </button>
                          </div>

                          <div className="space-y-4">
                            {/* Input Principal: Monto a Cobrar */}
                            <div className="bg-emerald-50/60 p-4 rounded-2xl border-2 border-emerald-200">
                              <label className="text-[11px] font-black uppercase text-emerald-900 tracking-wider block mb-1">
                                {t.amountToCharge} ($)
                              </label>
                              <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-emerald-600 text-2xl">$</span>
                                <input 
                                  autoFocus
                                  type="number"
                                  step="any"
                                  value={quickChargeForm.amount}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setQuickChargeForm(prev => ({ 
                                      ...prev, 
                                      amount: val,
                                      // If received was same or empty, sync received
                                      receivedAmount: prev.paymentMethod === 'efectivo' && (!prev.receivedAmount || prev.receivedAmount === prev.amount) ? val : prev.receivedAmount
                                    }));
                                  }}
                                  placeholder="0.00"
                                  className="w-full bg-white border-2 border-emerald-300 rounded-2xl py-3.5 pl-10 pr-4 font-black text-emerald-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 transition-all text-3xl tabular-nums shadow-inner"
                                />
                              </div>

                              {/* Botones de Montos Rápidos */}
                              <div className="mt-3">
                                <div className="text-[9px] font-black uppercase text-emerald-800 tracking-wider mb-1 flex items-center justify-between">
                                  <span>{t.quickAmounts}:</span>
                                  <button 
                                    type="button" 
                                    onClick={() => setQuickChargeForm(prev => ({ ...prev, amount: '', receivedAmount: '' }))}
                                    className="text-emerald-700 hover:underline lowercase font-bold"
                                  >
                                    {t.clear}
                                  </button>
                                </div>
                                <div className="grid grid-cols-6 gap-1.5">
                                  {[50, 100, 200, 500, 1000, 2000].map(val => (
                                    <button
                                      key={val}
                                      type="button"
                                      onClick={() => {
                                        const current = parseFloat(quickChargeForm.amount) || 0;
                                        const next = (current + val).toString();
                                        setQuickChargeForm(prev => ({
                                          ...prev,
                                          amount: next,
                                          receivedAmount: prev.paymentMethod === 'efectivo' && (!prev.receivedAmount || prev.receivedAmount === prev.amount) ? next : prev.receivedAmount
                                        }));
                                      }}
                                      className="bg-white hover:bg-emerald-600 hover:text-white text-emerald-800 border border-emerald-300 py-1.5 rounded-xl font-black text-xs transition-colors shadow-xs"
                                    >
                                      +{val}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Concepto / Descripción */}
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-black uppercase text-gray-500 tracking-wider flex items-center justify-between">
                                <span>{t.conceptReason}</span>
                                <span className="text-[9px] text-gray-400 font-normal">{t.optional}</span>
                              </label>
                              <input 
                                type="text"
                                value={quickChargeForm.concept}
                                onChange={(e) => setQuickChargeForm(prev => ({ ...prev, concept: e.target.value }))}
                                placeholder="Ej: Cobro Directo, Servicio, Reparación..."
                                className="w-full bg-gray-50 border-2 border-gray-200 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-emerald-500 transition-all text-sm"
                              />
                            </div>

                            {/* Selector de Método de Pago */}
                            <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase text-gray-500 tracking-wider">
                                {t.paymentMethod}
                              </label>
                              <div className="grid grid-cols-4 gap-1.5 bg-gray-100 p-1 rounded-2xl">
                                {[
                                  { id: 'efectivo', label: t.paymentMethodCash, icon: Banknote },
                                  { id: 'tarjeta', label: t.paymentMethodCard, icon: CreditCard },
                                  { id: 'transferencia', label: t.paymentMethodTransfer, icon: ArrowRightLeft },
                                  { id: 'dolares', label: 'USD ($)', icon: DollarSign },
                                ].map(m => {
                                  const IconComponent = m.icon;
                                  const isActive = quickChargeForm.paymentMethod === m.id;
                                  return (
                                    <button
                                      key={m.id}
                                      type="button"
                                      onClick={() => {
                                        setQuickChargeForm(prev => ({ 
                                          ...prev, 
                                          paymentMethod: m.id as any,
                                          receivedAmount: m.id === 'efectivo' ? prev.amount : ''
                                        }));
                                      }}
                                      className={`py-2 rounded-xl font-black text-xs flex flex-col items-center justify-center gap-1 transition-all ${
                                        isActive 
                                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200' 
                                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60'
                                      }`}
                                    >
                                      <IconComponent size={16} />
                                      <span>{m.label}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Detalles según método de pago */}
                              {quickChargeForm.paymentMethod === 'efectivo' && (
                                <div className="bg-emerald-50/50 p-3.5 rounded-2xl border border-emerald-200 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase text-emerald-900">{t.cashReceived}:</span>
                                    <input 
                                      type="number"
                                      step="any"
                                      value={quickChargeForm.receivedAmount}
                                      onChange={(e) => setQuickChargeForm(prev => ({ ...prev, receivedAmount: e.target.value }))}
                                      placeholder={quickChargeForm.amount || '0.00'}
                                      className="w-32 bg-white border border-emerald-300 rounded-xl px-2.5 py-1 text-right font-black text-emerald-800 outline-none text-base"
                                    />
                                  </div>
                                  {/* Cálculo de Cambio / Vuelto en tiempo real */}
                                  {(() => {
                                    const amountNum = parseFloat(quickChargeForm.amount) || 0;
                                    const recNum = parseFloat(quickChargeForm.receivedAmount) || amountNum;
                                    const change = recNum - amountNum;
                                    return (
                                      <div className="flex items-center justify-between pt-1 border-t border-emerald-200/60">
                                        <span className="text-[11px] font-black text-gray-600 uppercase">{t.changeToReturn}:</span>
                                        <span className={`text-lg font-black ${change < 0 ? 'text-red-500' : 'text-emerald-700'}`}>
                                          ${change >= 0 ? change.toFixed(2) : '0.00'}
                                        </span>
                                      </div>
                                    );
                                  })()}
                                </div>
                              )}

                              {quickChargeForm.paymentMethod === 'tarjeta' && (
                                <div className="bg-blue-50 p-3 rounded-2xl border border-blue-200">
                                  <label className="text-[10px] font-black uppercase text-blue-900 block mb-1">{t.cardReference}</label>
                                  <input 
                                    type="text"
                                    value={quickChargeForm.reference}
                                    onChange={(e) => setQuickChargeForm(prev => ({ ...prev, reference: e.target.value }))}
                                    placeholder="Ej: Autorización 938201"
                                    className="w-full bg-white border border-blue-300 rounded-xl p-2 font-bold text-gray-800 text-sm outline-none"
                                  />
                                </div>
                              )}

                              {quickChargeForm.paymentMethod === 'transferencia' && (
                                <div className="bg-purple-50 p-3 rounded-2xl border border-purple-200 grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-[10px] font-black uppercase text-purple-900 block mb-1">{t.bank}</label>
                                    <select 
                                      value={quickChargeForm.bank}
                                      onChange={(e) => setQuickChargeForm(prev => ({ ...prev, bank: e.target.value }))}
                                      className="w-full bg-white border border-purple-300 rounded-xl p-2 font-bold text-gray-800 text-xs outline-none"
                                    >
                                      {BANKS.map(b => <option key={b} value={b}>{b}</option>)}
                                    </select>
                                  </div>
                                  <div>
                                    <label className="text-[10px] font-black uppercase text-purple-900 block mb-1">{t.refNumber}</label>
                                    <input 
                                      type="text"
                                      value={quickChargeForm.reference}
                                      onChange={(e) => setQuickChargeForm(prev => ({ ...prev, reference: e.target.value }))}
                                      placeholder="Ej: Ref 8820"
                                      className="w-full bg-white border border-purple-300 rounded-xl p-2 font-bold text-gray-800 text-xs outline-none"
                                    />
                                  </div>
                                </div>
                              )}

                              {quickChargeForm.paymentMethod === 'dolares' && (
                                <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200 space-y-1.5">
                                  <div className="flex justify-between text-xs font-bold text-amber-900">
                                    <span>{t.usdRate}: ${usdRate}</span>
                                    <span>{t.totalUsd}: ${((parseFloat(quickChargeForm.amount) || 0) / usdRate).toFixed(2)} USD</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase text-amber-900">{t.usdReceived}:</span>
                                    <input 
                                      type="number"
                                      step="any"
                                      value={quickChargeForm.receivedAmount}
                                      onChange={(e) => setQuickChargeForm(prev => ({ ...prev, receivedAmount: e.target.value }))}
                                      placeholder={((parseFloat(quickChargeForm.amount) || 0) / usdRate).toFixed(2)}
                                      className="w-28 bg-white border border-amber-300 rounded-xl px-2 py-1 text-right font-black text-amber-800 text-sm outline-none"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Opciones extras: Imprimir Ticket */}
                            <div className="flex items-center justify-between pt-1">
                              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-gray-600">
                                <input 
                                  type="checkbox"
                                  checked={quickChargeForm.printTicket}
                                  onChange={(e) => setQuickChargeForm(prev => ({ ...prev, printTicket: e.target.checked }))}
                                  className="w-4 h-4 text-emerald-600 rounded"
                                />
                                <span>{t.printTicketOnCharge}</span>
                              </label>
                            </div>
                          </div>

                          {/* Botones de Acción */}
                          <div className="flex flex-col sm:flex-row gap-2.5 mt-6 pt-4 border-t border-gray-100">
                            <button 
                              type="button"
                              onClick={() => setShowQuickChargeDialog(false)}
                              className="bg-gray-100 hover:bg-gray-200 text-gray-700 py-3.5 px-4 rounded-2xl font-black text-sm transition-all text-center order-3 sm:order-1"
                            >
                              {t.cancel}
                            </button>

                            <button 
                              type="button"
                              disabled={!quickChargeForm.amount || parseFloat(quickChargeForm.amount) <= 0}
                              onClick={handleAddQuickChargeToCart}
                              className={`py-3.5 px-4 rounded-2xl font-black text-sm transition-all flex items-center justify-center gap-2 border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 order-2 ${
                                !quickChargeForm.amount || parseFloat(quickChargeForm.amount) <= 0
                                  ? 'opacity-40 cursor-not-allowed border-gray-300 text-gray-400'
                                  : 'cursor-pointer'
                              }`}
                              title="Añadir este cobro como ítem al carrito actual"
                            >
                              <ShoppingCart size={16} /> {t.addToInvoice}
                            </button>

                            <button 
                              type="button"
                              disabled={!quickChargeForm.amount || parseFloat(quickChargeForm.amount) <= 0}
                              onClick={handleDirectQuickCharge}
                              className={`flex-1 py-4 px-5 rounded-2xl font-black text-base sm:text-lg transition-all shadow-[0_6px_0_0_rgba(5,150,105,1)] active:translate-y-1 active:shadow-none flex items-center justify-center gap-2 text-white order-1 sm:order-3 ${
                                !quickChargeForm.amount || parseFloat(quickChargeForm.amount) <= 0
                                ? 'bg-gray-300 text-gray-500 shadow-none cursor-not-allowed'
                                : 'bg-emerald-600 hover:bg-emerald-500 cursor-pointer'
                              }`}
                            >
                              <Zap size={20} /> {t.chargeNowButton}
                            </button>
                          </div>
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>

                  {/* Modal de Báscula */}
                  <AnimatePresence>
                    {productPendingWeight && (
                      <div className="fixed inset-0 z-[400] flex items-center justify-center p-4">
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          onClick={() => setProductPendingWeight(null)}
                          className="absolute inset-0 bg-blue-950/80 backdrop-blur-sm"
                        />
                        <motion.div
                          initial={{ scale: 0.9, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.9, opacity: 0 }}
                          className="bg-white rounded-[2.5rem] border-4 border-blue-400 p-8 w-full max-w-md relative z-10 shadow-2xl"
                        >
                          <div className="flex justify-between items-center mb-6">
                            <div className="flex items-center gap-3">
                              <div className="bg-blue-600 p-3 rounded-2xl text-white">
                                <Scale size={24} />
                              </div>
                              <h3 className="text-2xl font-black text-gray-800 tracking-tighter uppercase italic">Lectura de Báscula</h3>
                            </div>
                            <button 
                              onClick={() => setProductPendingWeight(null)}
                              className="text-gray-400 hover:text-blue-600 transition-colors"
                            >
                              <X size={24} />
                            </button>
                          </div>

                          <div className="text-center mb-8 bg-blue-50 p-8 rounded-[2rem] border-2 border-blue-100 flex flex-col items-center">
                            <p className="text-xs font-black text-blue-400 uppercase tracking-widest mb-1">{productPendingWeight.description || productPendingWeight.name}</p>
                            <div className="text-6xl font-black text-blue-700 font-mono tracking-tighter tabular-nums">
                              {currentScaleWeight.toFixed(2)} <span className="text-2xl opacity-40 italic">lb</span>
                            </div>
                            <p className="text-[10px] font-bold text-blue-400 mt-2 uppercase tracking-widest italic">Pesando en tiempo real...</p>
                            {!isScaleConnected && (
                              <button 
                                onClick={handleConnectScale}
                                className="mt-4 text-xs font-black text-red-500 underline uppercase animate-pulse"
                              >
                                Conectar Báscula
                              </button>
                            )}
                          </div>
                          
                          <div className="space-y-4">
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block text-center">Ajuste Manual / Peso Final</label>
                            <input 
                              autoFocus
                              type="number"
                              step="0.01"
                              value={currentScaleWeight || ''}
                              onChange={(e) => setCurrentScaleWeight(parseFloat(e.target.value) || 0)}
                              className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 text-center font-black text-3xl text-gray-800 outline-none focus:border-blue-500 transition-all"
                            />
                            <div className="flex justify-between font-black text-xs text-gray-400 px-1 italic">
                              <span>PRECIO LB: ${productPendingWeight.sellPrice.toFixed(2)}</span>
                              <span className="text-blue-600">TOTAL: ${(currentScaleWeight * productPendingWeight.sellPrice).toFixed(2)}</span>
                            </div>
                          </div>

                          <button 
                            disabled={currentScaleWeight <= 0}
                            onClick={() => {
                              const weight = parseFloat(currentScaleWeight.toString());
                              if (isNaN(weight) || weight <= 0) {
                                showMessage('Peso inválido', 'error');
                                return;
                              }

                              setCart(prev => {
                                const newCartItemId = `${productPendingWeight.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                                return [...prev, { 
                                  id: productPendingWeight.id, 
                                  cartItemId: newCartItemId,
                                  name: productPendingWeight.description || productPendingWeight.name, 
                                  price: productPendingWeight.sellPrice || productPendingWeight.price, 
                                  costPrice: productPendingWeight.costPrice || 0,
                                  quantity: weight 
                                }];
                              });

                              setProductPendingWeight(null);
                              showMessage('Peso registrado', 'success');
                            }}
                            className={`w-full mt-8 py-5 rounded-2xl font-black text-xl transition-all shadow-[0_8px_0_0_rgba(29,78,216,1)] active:translate-y-1 active:shadow-none flex items-center justify-center gap-3 ${
                              currentScaleWeight <= 0
                              ? 'bg-gray-300 text-gray-500 shadow-none cursor-not-allowed'
                              : 'bg-blue-600 text-white hover:bg-blue-500'
                            }`}
                          >
                             ACEPTAR PESO
                          </button>
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          ) : currentView === 'ventas_historial' ? (
            <motion.div
              key="ventas-historial-view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full bg-white rounded-[2.5rem] shadow-2xl border-4 border-yellow-400 overflow-hidden"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-blue-600 to-blue-800 p-8 flex flex-col md:flex-row items-center justify-between gap-6 text-white">
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setCurrentView('ventas')}
                    className="bg-white/20 hover:bg-white/30 text-white p-3 sm:px-4 sm:py-2.5 rounded-2xl flex items-center gap-2 font-black text-xs uppercase tracking-wider border border-white/30 hover:scale-105 active:scale-95 transition-all shadow-md shrink-0 cursor-pointer"
                    title="Volver a Ventas"
                  >
                    <ArrowLeft size={20} />
                    <span className="hidden sm:inline">Volver a Ventas</span>
                  </button>
                  <div className="bg-white/20 p-4 rounded-3xl backdrop-blur-md">
                    <History size={40} />
                  </div>
                  <div>
                    <h2 className="text-4xl font-black uppercase italic tracking-tighter leading-tight">Ventas del Día y Devoluciones</h2>
                    <p className="text-blue-200 font-bold uppercase text-[10px] tracking-[0.2em] mt-1 pl-1">Historial de Facturación y Control de Stock</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                   <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-300" size={20} />
                    <input 
                      type="text"
                      value={salesSearchTerm}
                      onChange={(e) => setSalesSearchTerm(e.target.value)}
                      placeholder="Ticket, Cliente o Cajero..."
                      className="w-full bg-blue-900/30 border-2 border-blue-400/30 rounded-2xl py-4 pl-12 pr-4 font-bold text-white placeholder:text-blue-300 outline-none focus:border-blue-400 transition-all shadow-inner"
                    />
                  </div>
                  <div className="relative sm:w-48">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-300" size={20} />
                    <input 
                      type="date"
                      value={salesDateFilter}
                      onChange={(e) => setSalesDateFilter(e.target.value)}
                      className="w-full bg-blue-900/30 border-2 border-blue-400/30 rounded-2xl py-4 pl-12 pr-4 font-bold text-white outline-none focus:border-blue-400 transition-all shadow-inner text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Stats Summary Panel */}
              <div className="bg-blue-50/50 p-2 sm:p-3 border-b-2 border-blue-100 grid grid-cols-2 md:grid-cols-4 gap-2">
                <div className="bg-white p-3 sm:p-4 rounded-[2rem] shadow-sm border-2 border-blue-100 overflow-hidden">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 leading-none outline-none">TOTAL VENDIDO ({salesDateFilter || 'Todo'})</p>
                  <p className="text-2xl sm:text-3xl font-black text-blue-600 tracking-tighter italic truncate">
                    ${filteredSalesHistory.reduce((sum, s) => s.status !== 'cancelada' ? sum + s.total : sum, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="bg-white p-3 sm:p-4 rounded-[2rem] shadow-sm border-2 border-red-100">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 leading-none">FACTURAS EMITIDAS</p>
                  <p className="text-2xl sm:text-3xl font-black text-gray-800 tracking-tighter italic">{filteredSalesHistory.length}</p>
                </div>
                <div className="bg-white p-3 sm:p-4 rounded-[2rem] shadow-sm border-2 border-green-100">
                  <p className="text-[10px] font-black text-green-600 uppercase tracking-widest mb-1 leading-none">COMPLETAS</p>
                  <p className="text-2xl sm:text-3xl font-black text-green-600 tracking-tighter italic">{filteredSalesHistory.filter(s => s.status === 'completada').length}</p>
                </div>
                <div className="bg-white p-3 sm:p-4 rounded-[2rem] shadow-sm border-2 border-red-200">
                  <p className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-1 leading-none">CANCELADAS</p>
                  <p className="text-2xl sm:text-3xl font-black text-red-600 tracking-tighter italic">{filteredSalesHistory.filter(s => s.status === 'cancelada').length}</p>
                </div>
              </div>

              {/* Sales List Table */}
              <div className="p-2 sm:p-4">
                <div className="bg-white rounded-3xl sm:rounded-[2.5rem] border-2 border-gray-100 shadow-xl overflow-hidden overflow-x-auto">
                  <table className="w-full text-left min-w-[800px] lg:min-w-[1000px]">
                    <thead>
                      <tr className="bg-gray-50 border-b-2 border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Ticket</th>
                        <th className="px-6 py-4">Fecha/Hora</th>
                        <th className="px-6 py-4">Cliente</th>
                        <th className="px-6 py-4">Método</th>
                        <th className="px-6 py-4">Cajero</th>
                        <th className="px-6 py-4 text-right">Monto Total</th>
                        <th className="px-6 py-4 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-sm">
                      {filteredSalesHistory.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="px-6 py-20 text-center opacity-20">
                            <History size={64} className="mx-auto mb-4" />
                            <p className="text-2xl font-black uppercase italic tracking-tighter">No hay ventas registradas</p>
                          </td>
                        </tr>
                      ) : (
                        filteredSalesHistory.map(sale => {
                          const customer = customersList.find(c => c.id === sale.customerId);
                          return (
                            <tr key={sale.id} className={`hover:bg-yellow-50/50 transition-colors ${sale.status === 'cancelada' ? 'bg-red-50/50' : ''}`}>
                              <td className="px-6 py-4">
                                <div className={`flex items-center justify-center gap-2 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-tighter w-fit ${
                                  sale.status === 'cancelada' ? 'bg-red-100 text-red-600' : 
                                  sale.status === 'devuelta' ? 'bg-blue-100 text-blue-600' : 
                                  'bg-green-100 text-green-600'
                                }`}>
                                  {sale.status === 'cancelada' ? <Ban size={10} /> : 
                                   sale.status === 'devuelta' ? <RotateCcw size={10} /> : 
                                   <CheckCircle size={10} />}
                                  {sale.status}
                                </div>
                              </td>
                              <td className="px-6 py-4 font-black text-red-700 italic">#{sale.id.toString().slice(-6)}</td>
                              <td className="px-6 py-4">
                                <div className="flex flex-col">
                                  <span className="font-black text-gray-700 leading-none mb-1">{new Date(sale.date).toLocaleDateString([], { day: '2-digit', month: '2-digit', year: '2-digit' })}</span>
                                  <span className="text-[10px] font-bold text-gray-400">{new Date(sale.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex flex-col max-w-[180px]">
                                  <span className="font-black text-gray-700 leading-none mb-1 truncate uppercase italic">
                                    {customer?.name || 'Venta de Mostrador'}
                                  </span>
                                  <span className="text-[10px] font-bold text-gray-400">{customer?.rnc || 'ID: ' + sale.id.toString().slice(0,4)}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-[10px] font-black bg-gray-100 text-gray-500 px-2 py-0.5 rounded-lg uppercase italic tracking-tighter">
                                  {sale.paymentMethod}
                                </span>
                              </td>
                              <td className="px-6 py-4 font-black text-gray-500 text-[10px] uppercase italic">{sale.cashier}</td>
                              <td className="px-6 py-4 text-right">
                                <span className={`text-lg font-black tracking-tighter italic ${sale.status === 'cancelada' ? 'text-gray-300 line-through' : 'text-red-700'}`}>
                                  ${sale.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center justify-center gap-2">
                                  <button 
                                    onClick={() => setSelectedSaleDetail(sale)}
                                    className="p-2 bg-white border-2 border-gray-100 rounded-xl hover:bg-yellow-50 text-yellow-600 shadow-sm transition-all"
                                    title="Ver Detalles"
                                  >
                                    <Eye size={16} />
                                  </button>
                                  <button 
                                    onClick={() => handlePrintReceipt(sale)}
                                    className="p-2 bg-white border-2 border-gray-100 rounded-xl hover:bg-blue-50 text-blue-600 shadow-sm transition-all"
                                    title="Re-imprimir Ticket"
                                  >
                                    <Printer size={16} />
                                  </button>
                                  {sale.status !== 'cancelada' && (
                                    <button 
                                      onClick={() => handleCancelSale(sale)}
                                      className="p-2 bg-white border-2 border-gray-100 rounded-xl hover:bg-red-50 text-red-600 shadow-sm transition-all"
                                      title="Cancelar Factura"
                                    >
                                      <Ban size={16} />
                                    </button>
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

              {/* Detalle de Venta Overlay */}
              <AnimatePresence>
                {selectedSaleDetail && (
                  <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 overflow-hidden">
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setSelectedSaleDetail(null)}
                      className="absolute inset-0 bg-blue-950/80 backdrop-blur-md"
                    />
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0, y: 30 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.9, opacity: 0, y: 30 }}
                      className="bg-white rounded-[3rem] sm:rounded-[4rem] border-[8px] border-yellow-400 p-6 sm:p-10 w-full max-w-2xl relative z-10 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
                    >
                      <button 
                        onClick={() => setSelectedSaleDetail(null)}
                        className="absolute top-6 right-6 sm:top-10 sm:right-10 p-3 bg-blue-50 text-blue-500 rounded-2xl hover:bg-blue-100 transition-colors z-20"
                      >
                        <X size={24} />
                      </button>

                      <div className="flex items-center gap-4 mb-8">
                        <div className="w-16 h-16 bg-blue-600 rounded-[2rem] flex items-center justify-center text-white shadow-xl rotate-3">
                          <Ticket size={32} />
                        </div>
                        <div>
                          <h3 className="text-2xl sm:text-4xl font-black text-gray-800 tracking-tighter uppercase italic leading-none">Ticket #{selectedSaleDetail.id.toString().slice(-6)}</h3>
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] mt-1 pl-1">Detalle Maestro de Transacción</p>
                        </div>
                      </div>

                      <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar mb-8 space-y-6">
                        <div className="bg-gray-50 rounded-[2.5rem] p-6 sm:p-8 border-4 border-gray-100">
                           <table className="w-full">
                             <thead>
                               <tr className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] border-b-2 border-gray-200">
                                 <th className="pb-4 text-left">Producto / Servicio</th>
                                 <th className="pb-4 text-center">Cant.</th>
                                 <th className="pb-4 text-right">Precio</th>
                                 <th className="pb-4 text-right">Monto</th>
                                 <th className="pb-4 text-center">Dev.</th>
                               </tr>
                             </thead>
                             <tbody className="divide-y divide-gray-100">
                               {selectedSaleDetail.items.map((item, idx) => (
                                 <tr key={idx} className="group hover:bg-white/50 transition-colors">
                                   <td className="py-4">
                                      <p className="font-black text-gray-800 uppercase text-xs tracking-tighter leading-snug">{item.name}</p>
                                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest italic">{item.barcode || item.id}</p>
                                   </td>
                                   <td className="py-4 text-center font-black text-gray-600 italic text-sm">{item.quantity}</td>
                                   <td className="py-4 text-right font-bold text-gray-400 text-xs">${item.price.toFixed(2)}</td>
                                   <td className="py-4 text-right font-black text-blue-700 tracking-tighter italic text-base">${(item.price * item.quantity).toFixed(2)}</td>
                                   <td className="py-4 text-center">
                                      {selectedSaleDetail.status !== 'cancelada' && (
                                        <button 
                                          onClick={() => handleReturnItem(selectedSaleDetail, idx, 1)}
                                          className="p-2 bg-white border-2 border-gray-100 rounded-xl text-blue-500 hover:border-blue-500 hover:bg-blue-50 transition-all shadow-sm"
                                          title="Devolver 1 unidad"
                                        >
                                          <RotateCcw size={14} />
                                        </button>
                                      )}
                                   </td>
                                 </tr>
                               ))}
                             </tbody>
                           </table>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                           <div className="bg-blue-50 rounded-[2rem] p-6 border-4 border-blue-100 relative overflow-hidden group">
                              <DollarSign className="absolute -right-4 -bottom-4 text-blue-100 group-hover:text-blue-200 transition-colors" size={100} />
                              <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1 relative z-10 leading-none">Método de Cobro</p>
                              <p className="text-2xl font-black text-blue-900 uppercase italic tracking-tighter relative z-10">{selectedSaleDetail.paymentMethod}</p>
                              <div className="flex items-center gap-2 mt-2 relative z-10">
                                 <div className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white text-[10px] font-black uppercase italic">
                                    {selectedSaleDetail.cashier[0]}
                                 </div>
                                 <p className="text-[10px] font-black text-blue-600 uppercase italic tracking-tighter">Por: {selectedSaleDetail.cashier}</p>
                              </div>
                           </div>
                           <div className="bg-blue-600 rounded-[2rem] p-6 text-white text-right shadow-xl shadow-blue-200 border-4 border-blue-700 relative overflow-hidden group">
                              <ShoppingCart className="absolute -left-4 -bottom-4 text-blue-500 group-hover:text-blue-400 transition-colors" size={100} />
                              <p className="text-[10px] font-black text-blue-100 uppercase tracking-widest mb-1 relative z-10 leading-none">TOTAL NETO COBRADO</p>
                              <p className={`text-4xl font-black tracking-tighter italic relative z-10 ${selectedSaleDetail.status === 'cancelada' ? 'line-through decoration-white/50' : ''}`}>
                                ${selectedSaleDetail.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </p>
                              <div className="mt-2 inline-flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full relative z-10 backdrop-blur-md">
                                 {selectedSaleDetail.status === 'cancelada' ? <Ban size={10} /> : <CheckCircle size={10} />}
                                 <span className="text-[9px] font-black uppercase italic tracking-widest">{selectedSaleDetail.status}</span>
                              </div>
                           </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-4 mt-auto">
                         <button 
                           onClick={() => {
                             handlePrintReceipt(selectedSaleDetail);
                             setSelectedSaleDetail(null);
                           }}
                           className="flex-1 bg-gray-800 text-white py-6 rounded-3xl font-black text-xl uppercase italic tracking-tighter shadow-xl active:translate-y-1 transition-all flex items-center justify-center gap-3 border-4 border-transparent hover:border-gray-500"
                         >
                           <Printer size={28} /> RE-IMPRIMIR TICKET
                         </button>
                         {selectedSaleDetail.status !== 'cancelada' && (
                           <button 
                             onClick={() => {
                               handleCancelSale(selectedSaleDetail);
                               setSelectedSaleDetail(null);
                             }}
                             className="flex-1 bg-red-700 text-white py-6 rounded-3xl font-black text-xl uppercase italic tracking-tighter shadow-xl active:translate-y-1 transition-all flex items-center justify-center gap-3 border-4 border-red-800 hover:bg-red-600"
                           >
                             <Ban size={28} /> CANCELAR FACTURA
                           </button>
                         )}
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : currentView === 'cotizaciones' ? (
            <motion.div
              key="cotizaciones-view"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full bg-white rounded-3xl shadow-2xl overflow-hidden border-4 border-orange-400"
            >
              <div className="bg-gradient-to-r from-orange-500 to-red-600 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 text-white">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setCurrentView('ventas')}
                    className="bg-white/20 hover:bg-white/30 text-white p-2.5 sm:px-3.5 sm:py-2 rounded-2xl flex items-center gap-2 font-black text-xs uppercase tracking-wider border border-white/30 hover:scale-105 active:scale-95 transition-all shadow-md shrink-0 cursor-pointer"
                    title="Volver a Ventas"
                  >
                    <ArrowLeft size={18} />
                    <span className="hidden sm:inline">Volver a Ventas</span>
                  </button>
                  <div className="bg-white/20 p-3 rounded-2xl">
                    <FileText size={32} />
                  </div>
                  <div>
                    <h3 className="text-3xl font-black uppercase italic tracking-tighter italic">Cotizaciones</h3>
                    <p className="text-xs font-bold text-orange-100 uppercase tracking-widest pl-1">Presupuestos y Propuestas para Clientes</p>
                  </div>
                </div>

                <div className="relative flex-1 max-w-md">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-200">
                    <Search size={20} />
                  </div>
                  <input 
                    type="text"
                    value={quotationSearchTerm}
                    onChange={(e) => setQuotationSearchTerm(e.target.value)}
                    placeholder="Buscar por cliente o ID..."
                    className="w-full bg-white/10 border-2 border-white/20 rounded-2xl py-3 pl-12 pr-4 font-bold text-white placeholder:text-white/40 outline-none focus:bg-white/20 focus:border-white transition-all"
                  />
                </div>
              </div>

              <div className="p-4 lg:p-6">
                {quotationsList.length === 0 ? (
                  <div className="py-20 text-center opacity-20">
                    <ClipboardList size={120} className="mx-auto mb-4" />
                    <h4 className="text-4xl font-black uppercase tracking-tighter italic">No hay cotizaciones</h4>
                    <p className="font-bold text-xl uppercase tracking-widest mt-2 font-mono">Genera una cotización desde el punto de venta</p>
                    <button 
                      onClick={() => setCurrentView('ventas')}
                      className="mt-8 bg-orange-600 text-white px-8 py-4 rounded-2xl font-black text-xl shadow-[0_5px_0_0_rgba(154,52,18,1)] active:translate-y-1 active:shadow-none transition-all flex items-center gap-2 mx-auto"
                    >
                      IR A VENTAS <ArrowRight size={20} />
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {quotationsList.filter(q => 
                      q.customerName.toLowerCase().includes(quotationSearchTerm.toLowerCase()) ||
                      q.id.toString().includes(quotationSearchTerm)
                    ).map(quot => (
                      <motion.div 
                        key={quot.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-gray-50 rounded-[2.5rem] border-2 border-gray-100 p-6 hover:shadow-xl hover:border-orange-300 transition-all group flex flex-col"
                      >
                        <div className="flex justify-between items-start mb-6">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center text-orange-600 font-black text-xl italic">
                              {quot.customerName.charAt(0)}
                            </div>
                            <div>
                              <h4 className="font-black text-gray-800 line-clamp-1 uppercase tracking-tighter">{quot.customerName}</h4>
                              <p className="text-[10px] font-bold text-gray-400">ID: #{quot.id.toString().slice(-6)}</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => deleteQuotation(quot.id)}
                            className="bg-white p-2 rounded-xl text-gray-300 hover:text-red-500 hover:bg-red-50 shadow-sm border border-gray-100 transition-all"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>

                        <div className="flex-1 space-y-3 mb-6">
                          <div className="flex justify-between items-center text-xs font-bold text-gray-500 px-1 border-b border-gray-200 pb-2">
                            <span className="uppercase tracking-widest italic">Artículos</span>
                            <span className="text-gray-800 uppercase">{quot.items.reduce((sum, i) => sum + i.quantity, 0)} Unidades</span>
                          </div>
                          <div className="max-h-24 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                            {quot.items.map((item, idx) => (
                              <div key={idx} className="flex justify-between text-[10px] font-bold text-gray-400">
                                <span className="line-clamp-1">{item.name} x{item.quantity}</span>
                                <span className="font-black text-gray-600 shrink-0">${(item.price * item.quantity).toFixed(0)}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="bg-white rounded-2xl p-4 border border-gray-100 mb-6 flex justify-between items-center shadow-inner">
                          <div className="text-left">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5 leading-none">TOTAL ESTIMADO</p>
                            <p className="text-2xl font-black text-orange-600 tracking-tighter italic leading-none">${quot.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5 leading-none">VENCE EL</p>
                            <p className="text-[11px] font-black text-gray-800">{new Date(quot.validUntil).toLocaleDateString()}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <button 
                            onClick={() => convertQuotationToCart(quot)}
                            className="bg-orange-600 hover:bg-orange-500 text-white p-2 rounded-xl font-black text-[9px] uppercase tracking-widest shadow-[0_3px_0_0_rgba(154,52,18,1)] active:translate-y-1 active:shadow-none transition-all flex flex-col items-center justify-center gap-1"
                            title="Convertir a Factura"
                          >
                            <ShoppingCart size={14} /> Facturar
                          </button>
                          <button 
                            onClick={() => handlePrintQuotation(quot)}
                            className="bg-gray-800 hover:bg-black text-white p-2 rounded-xl font-black text-[9px] uppercase tracking-widest shadow-[0_3px_0_0_rgba(0,0,0,1)] active:translate-y-1 active:shadow-none transition-all flex flex-col items-center justify-center gap-1"
                            title="Imprimir Directamente"
                          >
                            <Printer size={14} /> Imprimir
                          </button>
                          <button 
                            onClick={() => setViewingQuotation(quot)}
                            className="bg-white hover:bg-gray-50 text-gray-500 border-2 border-gray-100 p-2 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all flex flex-col items-center justify-center gap-1"
                            title="Ver Detalle"
                          >
                            <Eye size={14} /> Ver
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ) : currentView === 'productos' ? (
            <motion.div
              key="productos-view"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full bg-white rounded-3xl shadow-2xl overflow-hidden border-4 border-yellow-400"
            >
              {/* Header Naranja/Amarillo */}
              <div className="bg-gradient-to-r from-yellow-500 to-orange-500 p-4 flex items-center justify-between gap-3 text-white font-black">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      if (productMode !== 'nuevo' || isSearchingToModify || isSearchingToDelete) {
                        setProductMode('nuevo');
                        setIsSearchingToModify(false);
                        setIsSearchingToDelete(false);
                        setEditingProductId(null);
                      } else {
                        setCurrentView('ventas');
                      }
                    }}
                    className="bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-xl text-xs uppercase font-black transition-all border border-white/30 hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-sm"
                    title="Volver"
                  >
                    <ArrowLeft size={16} />
                    <span>{productMode !== 'nuevo' || isSearchingToModify || isSearchingToDelete ? 'Volver a Registro' : 'Volver a Ventas'}</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <Tag size={24} />
                    <span className="text-xl uppercase tracking-tighter">PRODUCTOS</span>
                  </div>
                </div>

                {productMode !== 'nuevo' && (
                  <button
                    onClick={() => {
                      setProductMode('nuevo');
                      setIsSearchingToModify(false);
                      setIsSearchingToDelete(false);
                      setEditingProductId(null);
                    }}
                    className="bg-white text-orange-600 hover:bg-yellow-50 px-3 py-1 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1 shadow-sm transition-all cursor-pointer"
                  >
                    <ArrowLeft size={14} /> Modo Registro
                  </button>
                )}
              </div>

              {/* Alertas de Stock Bajo (Nueva Sección Solicitada) */}
              <AnimatePresence>
                {isQuickAddOpen && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-[60] bg-yellow-500/95 backdrop-blur-md p-8 flex flex-col items-center justify-center overflow-y-auto"
                  >
                    <div className="w-full max-w-lg bg-white rounded-[2rem] sm:rounded-[3rem] shadow-2xl p-6 sm:p-8 border-4 sm:border-8 border-yellow-300 relative">
                      <button 
                        onClick={() => setIsQuickAddOpen(false)}
                        className="absolute -top-3 -right-3 sm:-top-4 sm:-right-4 bg-red-600 text-white p-2 sm:p-3 rounded-full shadow-xl hover:bg-red-700 transition-colors"
                      >
                        <X size={20} />
                      </button>

                      <div className="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
                        <div className="bg-yellow-100 p-3 sm:p-4 rounded-2xl sm:rounded-3xl">
                          <Zap className="w-6 h-6 sm:w-8 sm:h-8 text-yellow-600 fill-yellow-600" />
                        </div>
                        <div>
                          <h3 className="text-xl sm:text-3xl font-black text-gray-800 tracking-tighter uppercase">Alta Rápida</h3>
                          <p className="text-gray-400 font-bold uppercase text-[8px] sm:text-[10px] tracking-widest leading-none">Registro Express de Productos</p>
                        </div>
                      </div>

                      <div className="space-y-4 sm:space-y-6">
                        <div className="space-y-1 sm:space-y-2">
                          <label className="font-black text-gray-700 uppercase text-[10px] tracking-widest pl-1">Código de Barras</label>
                          <input 
                            autoFocus
                            type="text"
                            value={productForm.barcode}
                            onChange={(e) => {
                              const val = e.target.value;
                              setProductForm({...productForm, barcode: val});
                              
                              const trimmed = val.trim();
                              // Auto-search in Quick Add only for exact barcode match
                              if (trimmed.length >= 3) {
                                const existing = productsList.find(p => (p.barcode || '').toString().trim() === trimmed);
                                if (existing) {
                                  loadProductData(existing);
                                  setIsQuickAddOpen(false);
                                  showMessage('Producto encontrado y cargado', 'info');
                                  setTimeout(() => descriptionInputRef.current?.focus(), 100);
                                }
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                // Direct search on Enter in Quick Add
                                const val = (productForm.barcode || '').trim();
                                if (val) {
                                  const existing = productsList.find(p => (p.barcode || '').toString().trim() === val || String(p.id) === val);
                                  if (existing) {
                                    loadProductData(existing);
                                    setIsQuickAddOpen(false);
                                    showMessage('Producto encontrado y cargado', 'info');
                                    setTimeout(() => descriptionInputRef.current?.focus(), 100);
                                    return;
                                  }
                                }
                                document.getElementById('quick-name')?.focus();
                              }
                            }}
                            className="w-full bg-yellow-50 border-2 sm:border-4 border-yellow-100 rounded-xl sm:rounded-2xl p-3 sm:p-5 font-black text-lg sm:text-2xl text-yellow-700 outline-none focus:border-yellow-300 transition-all placeholder:text-yellow-200"
                            placeholder="00000000"
                          />
                        </div>

                        <div className="space-y-1 sm:space-y-2">
                          <label className="font-black text-gray-700 uppercase text-[10px] tracking-widest pl-1">Nombre / Descripción</label>
                          <input 
                            id="quick-name"
                            type="text"
                            value={productForm.description}
                            onChange={(e) => setProductForm({...productForm, description: e.target.value})}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') document.getElementById('quick-price')?.focus();
                            }}
                            className="w-full bg-gray-50 border-2 sm:border-4 border-gray-100 rounded-xl sm:rounded-2xl p-3 sm:p-5 font-black text-lg sm:text-2xl text-gray-700 outline-none focus:border-yellow-300 transition-all placeholder:text-gray-200"
                            placeholder="Nombre del Producto"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                          <div className="space-y-1 sm:space-y-2">
                            <label className="font-black text-gray-700 uppercase text-[10px] tracking-widest pl-1">Precio Venta</label>
                            <div className="relative">
                              <DollarSign className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 text-green-500" size={18} sm:size={24} />
                              <input 
                                id="quick-price"
                                type="number"
                                value={productForm.sellPrice || ''}
                                onChange={(e) => setProductForm({...productForm, sellPrice: parseFloat(e.target.value) || 0})}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    if (!productForm.barcode?.trim() || !productForm.description?.trim() || !productForm.sellPrice) {
                                      showMessage('Completa los campos obligatorios', 'error');
                                      return;
                                    }
                                    if (saveProduct()) {
                                      setIsQuickAddOpen(false);
                                    }
                                  }
                                }}
                                className="w-full bg-green-50 border-2 sm:border-4 border-green-100 rounded-xl sm:rounded-2xl p-3 sm:p-5 pl-8 sm:pl-12 font-black text-lg sm:text-2xl text-green-700 outline-none focus:border-green-300 transition-all"
                              />
                            </div>
                          </div>
                          <div className="space-y-1 sm:space-y-2">
                            <label className="font-black text-gray-700 uppercase text-[10px] tracking-widest pl-1">Stock Inicial</label>
                            <input 
                              type="number"
                              value={productForm.currentStock || ''}
                              onChange={(e) => setProductForm({...productForm, currentStock: parseFloat(e.target.value) || 0})}
                              className="w-full bg-blue-50 border-2 sm:border-4 border-blue-100 rounded-xl sm:rounded-2xl p-3 sm:p-5 font-black text-lg sm:text-2xl text-blue-700 outline-none focus:border-blue-300 transition-all"
                            />
                          </div>
                        </div>

                        <button 
                          onClick={() => {
                            if (!productForm.barcode?.trim() || !productForm.description?.trim() || !productForm.sellPrice) {
                              showMessage('Completa los campos obligatorios', 'error');
                              return;
                            }
                            if (saveProduct()) {
                              setIsQuickAddOpen(false);
                            }
                          }}
                          className="w-full bg-red-600 text-white py-6 rounded-[2rem] font-black text-2xl shadow-[0_12px_0_0_rgba(185,28,28,1)] active:translate-y-2 active:shadow-none transition-all flex items-center justify-center gap-3 uppercase tracking-tighter mt-4"
                        >
                          <Plus size={32} /> Registrar Ahora
                        </button>
                        <p className="text-[10px] text-gray-300 font-bold text-center uppercase tracking-widest">Se asignará al depto. "Sin Departamento" por defecto</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Alertas de Stock Bajo (Nueva Sección Solicitada) */}
              {lowStockProducts.length > 0 && (
                <div className="bg-red-50 border-b-4 border-red-500 p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-red-700 font-black flex items-center gap-2 uppercase tracking-tighter">
                      <AlertTriangle className="animate-pulse" size={24} /> 
                      ¡ATENCIÓN! {lowStockProducts.length} PRODUCTOS CON STOCK BAJO
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {lowStockProducts.map((product) => (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        key={product.id}
                        className="bg-white p-3 rounded-2xl border-2 border-red-100 shadow-sm flex items-center gap-4 group hover:border-red-300 transition-colors cursor-pointer"
                        onClick={() => {
                          setProductForm({
                            barcode: product.barcode || product.id.toString(),
                            description: product.description || product.name,
                            sellType: product.sellType || 'unit',
                            costPrice: product.costPrice || (product.price * 0.7),
                            sellPrice: product.sellPrice || product.price,
                            wholesalePrice: product.wholesalePrice || (product.price * 0.9),
                            department: product.department || product.category,
                            useInventory: product.useInventory !== undefined ? product.useInventory : true,
                            currentStock: product.currentStock !== undefined ? product.currentStock : product.stock,
                            minStock: product.minStock || 5,
                            image: product.image || null
                          });
                          setEditingProductId(product.id);
                          setProductMode('modificar');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center text-red-600 shrink-0 overflow-hidden">
                          {product.image ? (
                            <img src={product.image} alt={product.name} className="w-full h-full object-cover rounded-xl" />
                          ) : (
                            <Package size={24} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-black text-gray-800 text-sm truncate uppercase">{product.name || product.description}</h4>
                          <div className="flex items-center gap-2">
                             <span className="text-red-600 font-black text-xs">Stock: {product.currentStock || product.stock}</span>
                             <span className="text-gray-400 text-[10px] font-bold">Mín: {product.minStock || 5}</span>
                          </div>
                        </div>
                        <div className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
                          <Pencil size={14} className="text-red-400" />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Toolbar */}
              <div className="bg-gray-100 p-2 border-b-2 border-gray-200 flex flex-wrap gap-2">
                {[
                  { id: 'nuevo', label: 'Nuevo', icon: FilePlus, p: 'canManageProducts' },
                  { id: 'quick', label: 'Alta Rápida', icon: Zap, p: 'canManageProducts' },
                  { id: 'modificar', label: 'Modificar', icon: Pencil, p: 'canManageProducts' },
                  { id: 'eliminar', label: 'Eliminar', icon: Trash2, p: 'canManageProducts' },
                  { id: 'deptos', label: 'Departamentos', icon: LayoutGrid, p: 'canManageProducts' },
                  { id: 'ventas', label: 'Ventas por Periodo', icon: BarChart3, p: 'canViewSales' },
                  { id: 'promos', label: 'Promociones', icon: Tag, p: 'canManageProducts' },
                  { id: 'importar', label: 'Importar ...', icon: FileUp, p: 'canManageProducts' },
                ].filter(btn => !btn.p || currentUser?.role === 'admin' || (currentUser?.permissions as any)?.[btn.p]).map((btn) => (
                  <button 
                    key={btn.id} 
                    onClick={() => {
                      if (btn.id === 'nuevo') {
                        setProductMode('nuevo');
                        setIsSearchingToModify(false);
                        setEditingProductId(null);
                        setProductForm({
                          barcode: '',
                          description: '',
                          sellType: 'unit',
                          costPrice: 0,
                          sellPrice: 0,
                          wholesalePrice: 0,
                          department: 'Sin Departamento',
                          useInventory: true,
                          currentStock: 0,
                          minStock: 0,
                          image: null
                        });
                      } else if (btn.id === 'quick') {
                        setProductMode('nuevo');
                        setIsSearchingToModify(false);
                        setEditingProductId(null);
                        setProductForm({
                          barcode: '',
                          description: '',
                          sellType: 'unit',
                          costPrice: 0,
                          sellPrice: 0,
                          wholesalePrice: 0,
                          department: 'Sin Departamento',
                          useInventory: true,
                          currentStock: 0,
                          minStock: 0,
                          image: null
                        });
                        setIsQuickAddOpen(true);
                      } else if (btn.id === 'modificar') {
                        setIsSearchingToModify(true);
                        setIsSearchingToDelete(false);
                        setEditingProductId(null);
                      } else if (btn.id === 'eliminar') {
                        if (productMode === 'modificar' && editingProductId) {
                          setConfirmDialog({
                            text: '¿Estás seguro de que deseas eliminar este producto?',
                            onConfirm: () => {
                              setProductsList(prev => prev.filter(p => String(p.id) !== String(editingProductId)));
                              cloudSync.deleteProduct(editingProductId);
                              setProductMode('nuevo');
                              setEditingProductId(null);
                              setProductForm({
                                barcode: '',
                                description: '',
                                sellType: 'unit',
                                costPrice: 0,
                                sellPrice: 0,
                                wholesalePrice: 0,
                                department: 'Sin Departamento',
                                useInventory: true,
                                currentStock: 0,
                                minStock: 0,
                                image: null
                              });
                              showMessage('Producto eliminado', 'success');
                            }
                          });
                        } else {
                          setIsSearchingToDelete(true);
                          setIsSearchingToModify(false);
                          setEditingProductId(null);
                        }
                      } else if (btn.id === 'deptos') {
                        setProductMode('departamentos');
                        setIsSearchingToModify(false);
                        setIsSearchingToDelete(false);
                      } else if (btn.id === 'ventas') {
                        setCurrentView('ventas_periodo');
                      } else if (btn.id === 'promos') {
                        setCurrentView('promociones');
                      } else if (btn.id === 'importar') {
                        setCurrentView('importar_productos');
                      }
                    }}
                    className={`bg-white border border-gray-300 px-4 py-2 rounded shadow-sm flex items-center gap-2 hover:bg-gray-50 transition-colors text-sm font-bold text-gray-700 ${
                      (btn.id === 'nuevo' && productMode === 'nuevo' && !isSearchingToModify && !isSearchingToDelete) || 
                      (btn.id === 'modificar' && isSearchingToModify) ||
                      (btn.id === 'eliminar' && isSearchingToDelete) ||
                      (btn.id === 'modificar' && productMode === 'modificar' && !isSearchingToModify && !isSearchingToDelete) ||
                      (btn.id === 'deptos' && productMode === 'departamentos')
                      ? 'border-blue-500 bg-blue-50' : ''
                    }`}
                  >
                    <btn.icon size={16} className="text-blue-600" />
                    {btn.label}
                  </button>
                ))}
              </div>

              {/* Formulario o Buscador de Modificar */}
              <div className="p-8 relative min-h-[400px] sm:min-h-[500px]">
                <AnimatePresence mode="wait">
                  {(isSearchingToModify || isSearchingToDelete) ? (
                    <motion.div
                      key="search-modify"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="absolute inset-0 flex items-center justify-center bg-gray-500/20 backdrop-blur-sm z-10"
                    >
                      <div className="bg-[#d1d1d1] p-1 shadow-xl border border-gray-400 w-full max-w-md">
                        <div className="bg-[#f0f0f0] border border-gray-300 p-6 flex flex-col items-center">
                          <h3 className="text-xl font-serif text-gray-800 mb-4">
                            {isSearchingToDelete ? 'Eliminar Producto' : 'Modificar Producto'}
                          </h3>
                          <div className="w-full space-y-2">
                            <label className="text-sm text-gray-700 font-serif block text-center">
                              Nombre o Código del Producto:
                            </label>
                            <input 
                              ref={modifySearchRef}
                              type="text"
                              value={modifySearchTerm}
                              onChange={(e) => {
                                const val = e.target.value;
                                setModifySearchTerm(val);
                                const trimmed = val.trim();
                                // Only auto-load on exact barcode/ID match to avoid hijacking partial name typing
                                if (trimmed.length >= 3) {
                                  const product = productsList.find(p => (p.barcode || '').toString().trim() === trimmed || String(p.id) === trimmed);
                                  if (product) {
                                    loadProductData(product);
                                  }
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') loadProductToModify();
                                if (e.key === 'Escape') {
                                  setIsSearchingToModify(false);
                                  setIsSearchingToDelete(false);
                                }
                              }}
                              className="w-full bg-[#fdfdfd] border border-gray-400 p-1 outline-none focus:border-blue-500 shadow-inner text-lg"
                            />
                          </div>
                          <button 
                            onClick={loadProductToModify}
                            className="mt-6 bg-[#e1e1e1] border border-gray-500 px-8 py-1 flex items-center gap-2 hover:bg-gray-200 active:bg-gray-300 transition-colors text-sm font-serif shadow-sm"
                          >
                            <Check size={14} className="text-green-600" /> Aceptar
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                  <h3 className="text-2xl font-black text-yellow-600 uppercase flex items-center gap-2">
                    <div className="w-8 h-8 bg-yellow-100 rounded flex items-center justify-center">
                      {productMode === 'nuevo' ? <FilePlus size={20} className="text-yellow-600" /> : 
                       productMode === 'modificar' ? <Pencil size={20} className="text-yellow-600" /> :
                       <LayoutGrid size={20} className="text-yellow-600" />}
                    </div>
                    {productMode === 'nuevo' ? 'NUEVO PRODUCTO' : 
                     productMode === 'modificar' ? 'MODIFICAR PRODUCTO' : 
                     'ADMINISTRAR DEPARTAMENTOS'}
                  </h3>

                  {productMode !== 'nuevo' && (
                    <button
                      onClick={() => {
                        setProductMode('nuevo');
                        setIsSearchingToModify(false);
                        setIsSearchingToDelete(false);
                        setEditingProductId(null);
                      }}
                      className="bg-yellow-100 hover:bg-yellow-200 text-yellow-800 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-sm"
                    >
                      <ArrowLeft size={16} /> Volver a Registro de Producto
                    </button>
                  )}
                </div>

                  {productMode === 'departamentos' ? (
                    <div className="space-y-8">
                      <div className="bg-yellow-50 p-6 rounded-3xl border-2 border-yellow-200">
                        <h4 className="font-black text-gray-700 mb-4 uppercase text-sm tracking-widest">Agregar Nuevo Departamento</h4>
                        <div className="flex gap-4">
                          <input 
                            type="text"
                            value={newDeptName}
                            onChange={(e) => setNewDeptName(e.target.value)}
                            placeholder="Nombre del departamento..."
                            className="flex-1 bg-white border-2 border-yellow-200 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-yellow-400 transition-colors"
                          />
                          <button 
                            onClick={() => {
                              if (newDeptName.trim()) {
                                if (departments.includes(newDeptName.trim())) {
                                  showMessage('Este departamento ya existe', 'error');
                                  return;
                                }
                                setDepartments([...departments, newDeptName.trim()]);
                                setNewDeptName('');
                                showMessage('Departamento agregado', 'success');
                              }
                            }}
                            className="bg-yellow-500 text-white px-6 rounded-xl font-black hover:bg-yellow-600 transition-colors flex items-center gap-2"
                          >
                            <Plus size={20} /> AGREGAR
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {departments.map((dept) => (
                          <div key={dept} className="bg-white p-4 rounded-2xl border-2 border-gray-100 flex justify-between items-center group hover:border-yellow-200 transition-colors">
                            <span className="font-bold text-gray-700">{dept}</span>
                            {dept !== 'Sin Departamento' && (
                              <button 
                                onClick={() => {
                                  setConfirmDialog({
                                    text: `¿Estás seguro de eliminar el departamento "${dept}"?`,
                                    onConfirm: () => {
                                      setDepartments(departments.filter(d => d !== dept));
                                      showMessage('Departamento eliminado', 'success');
                                    }
                                  });
                                }}
                                className="text-red-500 hover:text-red-700 p-2 transition-colors flex items-center gap-1"
                                title="Eliminar Departamento"
                              >
                                <Trash2 size={18} />
                                <span className="text-[10px] font-black uppercase">Eliminar</span>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="h-1 w-full bg-yellow-100 rounded-full mb-8" />
                      <div className="flex flex-col lg:flex-row gap-8">
                  {/* Columna Izquierda: Foto */}
                  <div className="w-full lg:w-64 flex flex-col items-center gap-4">
                    <label className="font-black text-gray-700 uppercase tracking-widest text-sm self-start">Foto del Producto</label>
                    <div 
                      className="w-full max-w-[240px] h-56 max-h-56 bg-yellow-50 border-4 border-dashed border-yellow-200 rounded-3xl flex flex-col items-center justify-center overflow-hidden relative group cursor-pointer hover:border-yellow-400 transition-colors"
                      onClick={() => document.getElementById('product-image-input')?.click()}
                    >
                      {productForm.image ? (
                        <>
                          <img src={productForm.image} alt="Preview" className="w-full h-full max-h-56 object-cover" referrerPolicy="no-referrer" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Camera className="text-white" size={48} />
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-col items-center text-yellow-400 group-hover:text-yellow-500 transition-colors">
                          <ImageIcon size={64} strokeWidth={1.5} />
                          <span className="font-bold text-sm mt-2">Subir Imagen</span>
                        </div>
                      )}
                      <input 
                        id="product-image-input"
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={handleImageUpload}
                      />
                    </div>
                    <p className="text-[10px] text-gray-400 font-bold text-center">Formatos: JPG, PNG. Máx 2MB</p>
                    {productForm.image && (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setProductForm(prev => ({ ...prev, image: null }));
                        }}
                        className="text-red-500 font-bold text-xs hover:underline"
                      >
                        Eliminar foto
                      </button>
                    )}
                  </div>

                  {/* Columna Derecha: Datos */}
                  <div className="flex-1 space-y-6">
                    {/* Código de Barras */}
                  <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                    <label className="w-full md:w-48 font-black text-gray-700 uppercase text-[10px] tracking-widest pl-1">Código de Barras</label>
                    <input 
                      ref={barcodeInputRef}
                      type="text"
                      value={productForm.barcode || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setProductForm({...productForm, barcode: val});
                        
                        const trimmed = val.trim();
                        // Auto-search if scanned barcode already exists
                        if (trimmed && productMode === 'nuevo' && trimmed.length >= 3) {
                          const existing = productsList.find(p => (p.barcode || '').toString().trim() === trimmed);
                          if (existing) {
                            loadProductData(existing);
                            showMessage('Producto encontrado y cargado', 'info');
                          }
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          // Force a search on Enter if not already found in onChange
                          const barcode = (productForm.barcode || '').trim();
                          if (barcode) {
                            const existing = productsList.find(p => (p.barcode || '').toString().trim() === barcode || String(p.id) === barcode);
                            if (existing) {
                              loadProductData(existing);
                              showMessage('Producto encontrado y cargado', 'info');
                              // Wait for state updates then focus description
                              setTimeout(() => descriptionInputRef.current?.focus(), 100);
                              return;
                            }
                          }
                          descriptionInputRef.current?.focus();
                        }
                      }}
                      className="flex-1 bg-yellow-50 border-2 border-yellow-200 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-yellow-400 transition-colors"
                      placeholder="Escanee o escriba el código..."
                    />
                  </div>

                  {/* Descripción */}
                  <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                    <label className="w-full md:w-48 font-black text-gray-700 uppercase text-[10px] tracking-widest pl-1">Descripción</label>
                    <input 
                      ref={descriptionInputRef}
                      type="text"
                      value={productForm.description || ''}
                      onChange={(e) => setProductForm({...productForm, description: e.target.value})}
                      className="flex-1 bg-yellow-50 border-2 border-yellow-200 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Se vende por */}
                  <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                    <label className="w-full md:w-48 font-black text-gray-700 uppercase text-[10px] tracking-widest pl-1">Se vende</label>
                    <div className="flex flex-wrap gap-2 sm:gap-6">
                      {[
                        { id: 'unit', label: 'Por Unidad/Pza' },
                        { id: 'bulk', label: 'A Granel (Usa Decimales)' },
                        { id: 'kit', label: 'Como paquete (kit)' },
                        { id: 'weight', label: 'Venta por Peso (Báscula)' },
                      ].map((type) => (
                        <label key={type.id} className="flex items-center gap-2 cursor-pointer group bg-gray-50 p-2 rounded-lg border border-transparent hover:border-yellow-200 transition-all">
                          <input 
                            type="radio"
                            name="sellType"
                            checked={productForm.sellType === type.id}
                            onChange={() => setProductForm({...productForm, sellType: type.id})}
                            className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500 focus:ring-yellow-400 border-gray-300"
                          />
                          <span className="font-bold text-gray-700 group-hover:text-yellow-600 transition-colors text-xs sm:text-sm">{type.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Precios */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                    {[
                      { id: 'costPrice', label: 'Precio Costo' },
                      { id: 'sellPrice', label: 'Precio Venta' },
                      { id: 'wholesalePrice', label: 'Precio Mayoreo' },
                    ].map((price) => (
                      <div key={price.id} className="space-y-1 sm:space-y-2">
                        <label className="font-black text-gray-700 uppercase text-[10px] tracking-widest pl-1">{price.label}</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-green-700 font-black">$</span>
                          <input 
                            type="number"
                            value={productForm[price.id as keyof typeof productForm] !== undefined ? productForm[price.id as keyof typeof productForm] : ''}
                            onChange={(e) => setProductForm({...productForm, [price.id]: parseFloat(e.target.value) || 0})}
                            className="w-full bg-yellow-50 border-2 border-yellow-200 rounded-xl p-3 pl-8 font-bold text-gray-700 outline-none focus:border-yellow-400 transition-colors"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Departamento */}
                  <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                    <label className="w-full md:w-48 font-black text-gray-700 uppercase text-[10px] tracking-widest pl-1">Departamento</label>
                    <div className="relative flex-1">
                      <select 
                        value={productForm.department}
                        onChange={(e) => setProductForm({...productForm, department: e.target.value})}
                        className="w-full bg-yellow-50 border-2 border-yellow-200 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-yellow-400 appearance-none transition-colors"
                      >
                        {departments.map(dept => (
                          <option key={dept} value={dept}>{dept}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-yellow-600 pointer-events-none" size={20} />
                    </div>
                  </div>
                  </div>
                </div>

                {/* Inventario Section */}
                  <div className="pt-8">
                    <div className="flex items-center gap-4 mb-6">
                      <h4 className="font-black text-gray-700 uppercase tracking-widest">Inventario</h4>
                      <div className="h-px flex-1 bg-gray-200" />
                    </div>
                    
                    <div className="space-y-6">
                      <label className="flex items-center gap-3 cursor-pointer group">
                        <input 
                          type="checkbox"
                          checked={productForm.useInventory}
                          onChange={(e) => setProductForm({...productForm, useInventory: e.target.checked})}
                          className="w-6 h-6 rounded border-gray-300 text-yellow-500 focus:ring-yellow-400"
                        />
                        <span className="font-bold text-gray-700 group-hover:text-yellow-600 transition-colors">Este producto SI utiliza inventario.</span>
                      </label>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="font-bold text-gray-600">Cantidad Actual</label>
                          <div className="flex flex-col gap-2">
                            <input 
                              type="number"
                              disabled={!productForm.useInventory}
                              value={productForm.currentStock !== undefined ? productForm.currentStock : ''}
                              onChange={(e) => setProductForm({...productForm, currentStock: parseFloat(e.target.value) || 0})}
                              className={`w-full border-2 rounded-xl p-3 font-bold text-gray-700 outline-none transition-colors ${productForm.useInventory ? 'bg-yellow-50 border-yellow-200 focus:border-yellow-400' : 'bg-gray-100 border-gray-200 cursor-not-allowed'}`}
                            />
                            
                            {productMode === 'modificar' && productForm.useInventory && (
                              <div className="bg-white p-4 rounded-2xl border-2 border-yellow-200 shadow-sm mt-2">
                                <span className="text-[10px] font-black uppercase text-yellow-600 block mb-2 tracking-widest">Ajuste Rápido de Stock</span>
                                <div className="flex gap-2">
                                  <input 
                                    type="number"
                                    value={stockAdjustment || ''}
                                    onChange={(e) => setStockAdjustment(e.target.value)}
                                    placeholder="Cant."
                                    className="w-20 bg-gray-50 border-2 border-gray-200 rounded-lg p-2 font-black text-center text-sm outline-none focus:border-yellow-400 transition-colors"
                                  />
                                  <button 
                                    onClick={() => {
                                      const adj = parseFloat(stockAdjustment);
                                      if (isNaN(adj) || adj === 0) return;
                                      
                                      const newStock = productForm.currentStock + adj;
                                      
                                      // Update form
                                      setProductForm({ ...productForm, currentStock: newStock });
                                      
                                      // Save immediately locally and to cloud
                                      if (editingProductId) {
                                        let updatedQuickProd: any = null;
                                        setProductsList(prev => prev.map(p => {
                                          if (String(p.id) === String(editingProductId)) {
                                            updatedQuickProd = { ...p, stock: newStock, currentStock: newStock };
                                            return updatedQuickProd;
                                          }
                                          return p;
                                        }));
                                        if (updatedQuickProd) cloudSync.saveProduct(updatedQuickProd);
                                        setStockAdjustment('');
                                        showMessage('Stock actualizado con éxito', 'success');
                                      }
                                    }}
                                    className="flex-1 bg-green-500 hover:bg-green-600 text-white font-black text-[10px] uppercase rounded-lg shadow-[0_3px_0_0_rgba(21,128,61,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-1"
                                  >
                                    <Plus size={12} /> Sumar
                                  </button>
                                  <button 
                                    onClick={() => {
                                      const adj = parseFloat(stockAdjustment);
                                      if (isNaN(adj) || adj === 0) return;
                                      
                                      const newStock = Math.max(0, productForm.currentStock - adj);
                                      
                                      // Update form
                                      setProductForm({ ...productForm, currentStock: newStock });
                                      
                                      // Save immediately locally and to cloud
                                      if (editingProductId) {
                                        let updatedQuickProd: any = null;
                                        setProductsList(prev => prev.map(p => {
                                          if (String(p.id) === String(editingProductId)) {
                                            updatedQuickProd = { ...p, stock: newStock, currentStock: newStock };
                                            return updatedQuickProd;
                                          }
                                          return p;
                                        }));
                                        if (updatedQuickProd) cloudSync.saveProduct(updatedQuickProd);
                                        setStockAdjustment('');
                                        showMessage('Stock actualizado con éxito', 'success');
                                      }
                                    }}
                                    className="flex-1 bg-red-500 hover:bg-red-600 text-white font-black text-[10px] uppercase rounded-lg shadow-[0_3px_0_0_rgba(153,27,27,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-1"
                                  >
                                    <Trash2 size={12} /> Restar
                                  </button>
                                </div>
                                <p className="text-[9px] text-gray-400 font-bold mt-2 text-center italic">Esto actualiza el inventario inmediatamente.</p>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="font-bold text-gray-600">Mínimo</label>
                          <input 
                            type="number"
                            disabled={!productForm.useInventory}
                            value={productForm.minStock}
                            onChange={(e) => setProductForm({...productForm, minStock: parseFloat(e.target.value) || 0})}
                            className={`w-full border-2 rounded-xl p-3 font-bold text-gray-700 outline-none transition-colors ${productForm.useInventory ? 'bg-yellow-50 border-yellow-200 focus:border-yellow-400' : 'bg-gray-100 border-gray-200 cursor-not-allowed'}`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                {/* Footer / Save Button */}
                <div className="mt-12 pt-8 border-t-2 border-gray-100 flex justify-center flex-col items-center gap-4">
                  <AnimatePresence>
                    {productSuccess && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="bg-green-100 border-2 border-green-500 text-green-700 px-6 py-3 rounded-xl font-black flex items-center gap-2"
                      >
                        <CheckCircle size={20} />
                        PRODUCTO {productMode === 'nuevo' ? 'CREADO' : 'MODIFICADO'} CON ÉXITO
                      </motion.div>
                    )}
                    {productError && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="bg-red-100 border-2 border-red-500 text-red-700 px-6 py-3 rounded-xl font-black flex items-center gap-2"
                      >
                        <AlertTriangle size={20} />
                        {productError}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div className="flex flex-wrap justify-center gap-4">
                    <button 
                      onClick={saveProduct}
                      className="bg-green-600 text-white px-12 py-5 rounded-2xl font-black text-2xl shadow-[0_8px_0_0_rgba(21,128,61,1)] active:translate-y-1 active:shadow-none transition-all flex items-center gap-3"
                    >
                      <Check size={28} /> GUARDAR PRODUCTO
                    </button>

                    {productMode === 'modificar' && editingProductId && (
                      <button 
                        onClick={() => {
                          setConfirmDialog({
                            text: '¿Estás seguro de que deseas eliminar este producto?',
                            onConfirm: () => {
                              setProductsList(prev => prev.filter(p => String(p.id) !== String(editingProductId)));
                              cloudSync.deleteProduct(editingProductId);
                              setProductMode('nuevo');
                              setEditingProductId(null);
                              setProductForm({
                                barcode: '',
                                description: '',
                                sellType: 'unit',
                                costPrice: 0,
                                sellPrice: 0,
                                wholesalePrice: 0,
                                department: 'Sin Departamento',
                                useInventory: true,
                                currentStock: 0,
                                minStock: 0,
                                image: null
                              });
                              showMessage('Producto eliminado', 'success');
                            }
                          });
                        }}
                        className="bg-red-600 text-white px-12 py-5 rounded-2xl font-black text-2xl shadow-[0_8px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none transition-all flex items-center gap-3"
                      >
                        <Trash2 size={28} /> ELIMINAR PRODUCTO
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Inventory Summary */}
            <div className="bg-gray-50 border-t-4 border-yellow-400 p-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-3xl shadow-sm border-2 border-blue-100 flex items-center gap-4">
                  <div className="bg-blue-100 p-4 rounded-2xl text-blue-600">
                    <Package size={32} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest leading-none mb-1">Total Productos</p>
                    <p className="text-3xl font-black text-gray-800">{inventoryStats.totalProducts}</p>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl shadow-sm border-2 border-red-100 flex items-center gap-4">
                  <div className="bg-red-100 p-4 rounded-2xl text-red-600">
                    <AlertTriangle size={32} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-red-400 uppercase tracking-widest leading-none mb-1">Stock Bajo</p>
                    <p className="text-3xl font-black text-gray-800">{inventoryStats.lowStockCount}</p>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl shadow-sm border-2 border-green-100 flex items-center gap-4">
                  <div className="bg-green-100 p-4 rounded-2xl text-green-600">
                    <TrendingUp size={32} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-green-400 uppercase tracking-widest leading-none mb-1">Valor Inventario</p>
                    <p className="text-3xl font-black text-gray-800">${inventoryStats.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
      </motion.div>
          ) : currentView === 'promociones' ? (
            <motion.div
              key="promociones-view"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full bg-white rounded-[2.5rem] shadow-2xl border-4 border-yellow-400 overflow-hidden"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-yellow-500 to-orange-500 p-6 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setCurrentView('productos')}
                    className="bg-white/20 hover:bg-white/30 text-white px-3.5 py-2 rounded-xl text-xs uppercase font-black transition-all border border-white/30 hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-sm"
                    title="Volver a Productos"
                  >
                    <ArrowLeft size={16} />
                    <span>Volver a Productos</span>
                  </button>
                  <Star size={32} />
                  <h2 className="text-3xl font-black uppercase italic tracking-tighter">Promociones</h2>
                </div>
                <button 
                  onClick={() => setCurrentView('productos')}
                  className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition-colors cursor-pointer"
                  title="Cerrar"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="p-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Formulario de Nueva / Editar Promoción */}
                  <div className="bg-yellow-50 p-6 sm:p-8 rounded-[2rem] border-2 border-yellow-200">
                    <div className="flex items-center justify-between mb-6 gap-2">
                      <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2">
                        {editingPromoId ? <Pencil className="text-yellow-600" /> : <Plus className="text-yellow-600" />}
                        {editingPromoId ? 'EDITAR PROMOCIÓN' : 'NUEVA PROMOCIÓN'}
                      </h3>
                      {editingPromoId && (
                        <button
                          onClick={() => {
                            setEditingPromoId(null);
                            setPromoProductSearch('');
                            setPromoForm({
                              title: '',
                              description: '',
                              price: '',
                              costPrice: '',
                              productIds: [],
                              image: null,
                              startDate: new Date().toISOString().split('T')[0],
                              endDate: new Date().toISOString().split('T')[0],
                              active: true
                            });
                          }}
                          className="text-xs font-black text-gray-500 hover:text-red-600 uppercase"
                        >
                          Cancelar edición
                        </button>
                      )}
                    </div>
                    
                    <div className="space-y-5">
                      <div className="space-y-2">
                        <label className="font-black text-gray-700 uppercase text-xs tracking-widest">Título de la Promo *</label>
                        <input 
                          type="text"
                          value={promoForm.title || ''}
                          onChange={(e) => setPromoForm({...promoForm, title: e.target.value})}
                          placeholder="Ej: Combo Familiar o 2x1 Refrescos"
                          className="w-full bg-white border-2 border-yellow-200 rounded-2xl p-3.5 font-bold text-gray-700 outline-none focus:border-yellow-400 transition-colors"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="font-black text-gray-700 uppercase text-xs tracking-widest">Precio de Oferta ($) *</label>
                          <div className="relative">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-black text-orange-600">$</span>
                            <input
                              type="number"
                              step="any"
                              min="0"
                              value={promoForm.price}
                              onChange={(e) => setPromoForm({...promoForm, price: e.target.value})}
                              placeholder="0.00"
                              className="w-full bg-white border-2 border-orange-300 rounded-2xl p-3.5 pl-8 font-black text-orange-600 text-lg outline-none focus:border-orange-500 transition-colors"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="font-black text-gray-700 uppercase text-xs tracking-widest">Costo Opcional ($)</label>
                          <div className="relative">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-black text-gray-400">$</span>
                            <input
                              type="number"
                              step="any"
                              min="0"
                              value={promoForm.costPrice}
                              onChange={(e) => setPromoForm({...promoForm, costPrice: e.target.value})}
                              placeholder="Auto"
                              className="w-full bg-white border-2 border-yellow-200 rounded-2xl p-3.5 pl-8 font-bold text-gray-700 text-lg outline-none focus:border-yellow-400 transition-colors"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="font-black text-gray-700 uppercase text-xs tracking-widest">Descripción</label>
                        <textarea 
                          value={promoForm.description || ''}
                          onChange={(e) => setPromoForm({...promoForm, description: e.target.value})}
                          placeholder="Detalles de la promoción..."
                          rows={2}
                          className="w-full bg-white border-2 border-yellow-200 rounded-2xl p-3.5 font-bold text-gray-700 outline-none focus:border-yellow-400 transition-colors resize-none"
                        />
                      </div>

                      {/* Productos incluidos (opcional) para descontar stock y calcular ahorro */}
                      <div className="bg-white p-4 rounded-2xl border-2 border-yellow-200 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <label className="font-black text-gray-700 uppercase text-[10px] tracking-widest">Productos incluidos (Opcional)</label>
                          <span className="text-[10px] font-bold text-orange-600">{promoForm.productIds.length} seleccionado(s)</span>
                        </div>
                        <input
                          type="text"
                          value={promoProductSearch}
                          onChange={(e) => setPromoProductSearch(e.target.value)}
                          placeholder="Buscar producto del inventario para vincular..."
                          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold text-gray-700 outline-none focus:border-orange-400"
                        />
                        {promoForm.productIds.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {promoForm.productIds.map(pid => {
                              const prod = productsList.find(p => String(p.id) === String(pid));
                              if (!prod) return null;
                              return (
                                <span
                                  key={String(pid)}
                                  className="inline-flex items-center gap-1 bg-orange-100 text-orange-800 px-2 py-1 rounded-lg text-[10px] font-black"
                                >
                                  <span className="truncate max-w-[140px]">{prod.name || prod.description}</span>
                                  <button
                                    type="button"
                                    onClick={() => setPromoForm(prev => ({ ...prev, productIds: prev.productIds.filter(id => String(id) !== String(pid)) }))}
                                    className="hover:text-red-600"
                                  >
                                    <X size={11} />
                                  </button>
                                </span>
                              );
                            })}
                          </div>
                        )}
                        {promoForm.productIds.length > 0 && (() => {
                          const linked = promoForm.productIds.map(id => productsList.find(p => String(p.id) === String(id))).filter(Boolean);
                          const normalTotal = linked.reduce((s, p: any) => s + Number(p.sellPrice ?? p.price ?? 0), 0);
                          const costTotal = linked.reduce((s, p: any) => s + Number(p.costPrice ?? 0), 0);
                          return (
                            <div className="flex items-center justify-between text-[10px] font-bold text-gray-500 pt-1 border-t border-gray-100">
                              <span>Precio normal: <strong className="text-gray-800">${normalTotal.toFixed(2)}</strong></span>
                              <span>Costo ref.: <strong className="text-gray-800">${costTotal.toFixed(2)}</strong></span>
                            </div>
                          );
                        })()}
                        {promoProductSearch.trim() && (
                          <div className="max-h-36 overflow-y-auto custom-scrollbar divide-y divide-gray-100 border border-gray-100 rounded-xl">
                            {productsList
                              .filter(p => {
                                const q = promoProductSearch.toLowerCase().trim();
                                return (p.name || '').toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q) || (p.barcode || '').toString().toLowerCase().includes(q);
                              })
                              .slice(0, 12)
                              .map(p => {
                                const selected = promoForm.productIds.some(id => String(id) === String(p.id));
                                return (
                                  <button
                                    key={String(p.id)}
                                    type="button"
                                    onClick={() => {
                                      setPromoForm(prev => {
                                        const nextIds = selected
                                          ? prev.productIds.filter(id => String(id) !== String(p.id))
                                          : [...prev.productIds, p.id];
                                        return { ...prev, productIds: nextIds };
                                      });
                                    }}
                                    className={`w-full px-3 py-2 flex items-center justify-between text-left text-xs transition-colors ${selected ? 'bg-orange-50 text-orange-800 font-black' : 'hover:bg-gray-50 text-gray-700 font-bold'}`}
                                  >
                                    <span className="truncate">{p.name || p.description}</span>
                                    <span className="shrink-0 ml-2">${Number(p.sellPrice ?? p.price ?? 0).toFixed(2)} {selected ? '✓' : '+'}</span>
                                  </button>
                                );
                              })}
                          </div>
                        )}
                        <p className="text-[10px] font-bold text-gray-400">Si vinculas productos, al facturar la promo en Ventas se descontarán automáticamente del inventario.</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="font-black text-gray-700 uppercase text-xs tracking-widest">Inicia</label>
                          <input 
                            type="date"
                            value={promoForm.startDate}
                            onChange={(e) => setPromoForm({...promoForm, startDate: e.target.value})}
                            className="w-full bg-white border-2 border-yellow-200 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-yellow-400 transition-colors"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="font-black text-gray-700 uppercase text-xs tracking-widest">Finaliza</label>
                          <input 
                            type="date"
                            value={promoForm.endDate}
                            onChange={(e) => setPromoForm({...promoForm, endDate: e.target.value})}
                            className="w-full bg-white border-2 border-yellow-200 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-yellow-400 transition-colors"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="font-black text-gray-700 uppercase text-xs tracking-widest">Imagen de la Promo</label>
                        <div className="flex items-center gap-4">
                          <div className="flex-1">
                            <label className="relative group cursor-pointer block">
                              <div className="bg-white border-2 border-dashed border-yellow-300 rounded-2xl p-4 text-center group-hover:border-yellow-500 transition-colors">
                                <div className="flex flex-col items-center gap-2">
                                  <Upload className="text-yellow-500" />
                                  <span className="text-sm font-bold text-gray-500">Subir Imagen</span>
                                </div>
                              </div>
                              <input 
                                type="file" 
                                accept="image/*"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    optimizeImage(file, (dataUrl) => {
                                      setPromoForm({...promoForm, image: dataUrl});
                                      showMessage('Imagen de promo optimizada', 'success');
                                    });
                                  }
                                }}
                                className="hidden" 
                              />
                            </label>
                          </div>
                          {promoForm.image && (
                            <div className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-yellow-400 shrink-0">
                              <img src={promoForm.image} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              <button 
                                onClick={() => setPromoForm({...promoForm, image: null})}
                                className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full shadow-lg"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <label className="flex items-center gap-3 cursor-pointer bg-white p-3 rounded-xl border border-yellow-200">
                        <input
                          type="checkbox"
                          checked={promoForm.active}
                          onChange={(e) => setPromoForm({...promoForm, active: e.target.checked})}
                          className="w-5 h-5 text-orange-500 rounded"
                        />
                        <span className="text-xs font-black uppercase text-gray-700">Mostrar disponible para facturar en Ventas</span>
                      </label>

                      <button 
                        onClick={() => {
                          if (!promoForm.title.trim()) {
                            showMessage('El título es obligatorio', 'error');
                            return;
                          }
                          const parsedPrice = parseFloat(String(promoForm.price));
                          if (isNaN(parsedPrice) || parsedPrice <= 0) {
                            showMessage('Ingresa un precio de oferta mayor a 0 para poder facturar la promoción en Ventas.', 'error');
                            return;
                          }
                          if (promoForm.startDate && promoForm.endDate && promoForm.endDate < promoForm.startDate) {
                            showMessage('La fecha de finalización no puede ser menor a la de inicio.', 'error');
                            return;
                          }
                          const linkedCost = promoForm.productIds
                            .map(id => productsList.find(p => String(p.id) === String(id)))
                            .filter(Boolean)
                            .reduce((sum, p: any) => sum + Number(p.costPrice || 0), 0);
                          const parsedCost = promoForm.costPrice !== '' ? parseFloat(String(promoForm.costPrice)) : linkedCost;
                          const safeCost = isNaN(parsedCost) ? 0 : Math.max(0, parsedCost);

                          const promoData: Promotion = {
                            id: editingPromoId || Date.now(),
                            title: promoForm.title.trim(),
                            description: (promoForm.description || '').trim(),
                            price: parsedPrice,
                            costPrice: safeCost,
                            productIds: promoForm.productIds,
                            image: promoForm.image,
                            startDate: promoForm.startDate,
                            endDate: promoForm.endDate,
                            active: promoForm.active
                          };

                          if (editingPromoId) {
                            setPromotionsList(prev => prev.map(p => p.id === editingPromoId ? promoData : p));
                            showMessage('Promoción actualizada y disponible en Ventas', 'success');
                          } else {
                            setPromotionsList(prev => [promoData, ...prev]);
                            showMessage('Promoción guardada y disponible para facturar en Ventas', 'success');
                          }

                          setEditingPromoId(null);
                          setPromoProductSearch('');
                          setPromoForm({
                            title: '',
                            description: '',
                            price: '',
                            costPrice: '',
                            productIds: [],
                            image: null,
                            startDate: new Date().toISOString().split('T')[0],
                            endDate: new Date().toISOString().split('T')[0],
                            active: true
                          });
                        }}
                        className="w-full bg-yellow-500 hover:bg-yellow-400 text-white py-4 rounded-2xl font-black text-xl shadow-[0_6px_0_0_rgba(202,138,4,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Save size={24} /> {editingPromoId ? 'ACTUALIZAR PROMOCIÓN' : 'GUARDAR PROMOCIÓN'}
                      </button>
                    </div>
                  </div>

                  {/* Listado de Promociones */}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2">
                        <ClipboardList className="text-orange-500" /> LISTADO DE PROMOS
                      </h3>
                      <button
                        onClick={() => {
                          setSelectedDeptFilter('Promociones');
                          setCurrentView('ventas');
                        }}
                        className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-xl text-xs font-black uppercase flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                      >
                        <ShoppingCart size={14} /> Ver en Ventas
                      </button>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-4 max-h-[750px] overflow-y-auto pr-2 custom-scrollbar">
                      {promotionsList.length === 0 ? (
                        <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-3xl p-12 text-center">
                          <Star size={48} className="text-gray-300 mx-auto mb-4" />
                          <p className="text-gray-400 font-bold">No hay promociones registradas</p>
                        </div>
                      ) : (
                        promotionsList.map((promo) => {
                          const status = getPromoStatus(promo);
                          const posItem = promoToPosItem(promo);
                          const statusStyles: Record<string, string> = {
                            activa: 'bg-green-100 text-green-700',
                            programada: 'bg-blue-100 text-blue-700',
                            vencida: 'bg-red-100 text-red-700',
                            pausada: 'bg-gray-200 text-gray-600'
                          };
                          return (
                            <motion.div 
                              layout
                              key={promo.id}
                              className="bg-white border-2 border-gray-100 rounded-[2rem] p-4 flex flex-col gap-3 group hover:border-orange-300 transition-colors shadow-sm"
                            >
                              <div className="flex gap-4">
                                <div className="w-24 h-24 rounded-2xl bg-gray-100 overflow-hidden flex-shrink-0 border border-gray-100">
                                  {promo.image ? (
                                    <img src={promo.image} alt={promo.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-orange-50 text-orange-300">
                                      <Star size={32} />
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex justify-between items-start gap-2">
                                    <div className="min-w-0">
                                      <h4 className="font-black text-gray-800 text-lg truncate">{promo.title}</h4>
                                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${statusStyles[status]}`}>
                                          {status}
                                        </span>
                                        <span className="text-base font-black text-orange-600">
                                          {posItem.price > 0 ? `$${posItem.price.toFixed(2)}` : 'Sin precio'}
                                        </span>
                                        {posItem.regularPrice > posItem.price && posItem.price > 0 && (
                                          <span className="text-xs text-gray-400 line-through font-bold">
                                            ${posItem.regularPrice.toFixed(2)}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <button 
                                      onClick={() => {
                                        setConfirmDialog({
                                          text: '¿Eliminar esta promoción?',
                                          onConfirm: () => {
                                            setPromotionsList(prev => prev.filter(p => p.id !== promo.id));
                                            if (editingPromoId === promo.id) setEditingPromoId(null);
                                            showMessage('Promoción eliminada', 'success');
                                          }
                                        });
                                      }}
                                      className="text-red-300 hover:text-red-500 p-1 transition-colors shrink-0"
                                      title="Eliminar promoción"
                                    >
                                      <Trash2 size={18} />
                                    </button>
                                  </div>
                                  {promo.description && (
                                    <p className="text-xs text-gray-500 font-medium line-clamp-2 mt-1.5">{promo.description}</p>
                                  )}
                                  {posItem.promoProducts.length > 0 && (
                                    <p className="text-[10px] font-black text-orange-600 mt-1">
                                      Incluye: {posItem.promoProducts.map(lp => lp.name).join(', ')}
                                    </p>
                                  )}
                                  <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest mt-2">
                                    <div className="flex items-center gap-1 text-blue-500">
                                      <Calendar size={12} /> {promo.startDate || 'Sin inicio'}
                                    </div>
                                    <div className="text-gray-300">/</div>
                                    <div className="flex items-center gap-1 text-red-500">
                                      <Calendar size={12} /> {promo.endDate || 'Sin fin'}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                                <button
                                  onClick={() => {
                                    setEditingPromoId(promo.id);
                                    setPromoForm({
                                      title: promo.title,
                                      description: promo.description || '',
                                      price: promo.price !== undefined ? promo.price : '',
                                      costPrice: promo.costPrice !== undefined ? promo.costPrice : '',
                                      productIds: Array.isArray(promo.productIds) ? promo.productIds : [],
                                      image: promo.image || null,
                                      startDate: promo.startDate || new Date().toISOString().split('T')[0],
                                      endDate: promo.endDate || new Date().toISOString().split('T')[0],
                                      active: promo.active
                                    });
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-yellow-50 hover:bg-yellow-100 text-yellow-800 border border-yellow-200 text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer"
                                >
                                  <Pencil size={12} /> Editar
                                </button>
                                <button
                                  onClick={() => {
                                    setPromotionsList(prev => prev.map(p => p.id === promo.id ? { ...p, active: !p.active } : p));
                                    showMessage(!promo.active ? 'Promoción activada en Ventas' : 'Promoción pausada', 'info');
                                  }}
                                  className={`px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase cursor-pointer ${
                                    promo.active
                                      ? 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200'
                                      : 'bg-green-50 hover:bg-green-100 text-green-700 border-green-200'
                                  }`}
                                >
                                  {promo.active ? 'Pausar' : 'Activar'}
                                </button>
                                {status === 'activa' && posItem.price > 0 && (
                                  <button
                                    onClick={() => {
                                      addToCart(posItem);
                                      setCurrentView('ventas');
                                      showMessage(`Promoción "${promo.title}" agregada a la factura`, 'success');
                                    }}
                                    className="ml-auto px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer"
                                  >
                                    <ShoppingCart size={12} /> Facturar en Ventas
                                  </button>
                                )}
                              </div>
                            </motion.div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : currentView === 'importar_productos' ? (
            <motion.div
              key="importar-view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full bg-white rounded-[2.5rem] shadow-2xl border-4 border-blue-400 overflow-hidden"
            >
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setCurrentView('productos')}
                    className="bg-white/20 hover:bg-white/30 text-white px-3.5 py-2 rounded-xl text-xs uppercase font-black transition-all border border-white/30 hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-sm"
                    title="Volver a Productos"
                  >
                    <ArrowLeft size={16} />
                    <span>Volver a Productos</span>
                  </button>
                  <FileUp size={32} />
                  <h2 className="text-3xl font-black uppercase italic tracking-tighter">Importar Productos</h2>
                </div>
                <button 
                  onClick={() => setCurrentView('productos')}
                  className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition-colors cursor-pointer"
                  title="Cerrar"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="p-10">
                <div className="max-w-2xl mx-auto text-center space-y-8">
                  <div className="bg-blue-50 p-8 rounded-[2rem] border-2 border-blue-100">
                    <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                      <FileSpreadsheet size={40} className="text-blue-600" />
                    </div>
                    <h3 className="text-2xl font-black text-gray-800 mb-2">Importación desde Excel</h3>
                    <p className="text-gray-500 font-medium mb-6">
                      Sube tu archivo de Excel con las columnas correspondientes para cargar tus productos de forma masiva.
                    </p>

                    <div className="grid grid-cols-2 gap-4 text-left mb-8">
                      <div className="bg-white p-4 rounded-2xl border border-blue-100">
                        <h4 className="font-black text-blue-600 text-xs uppercase mb-2">Columnas Requeridas</h4>
                        <ul className="text-xs text-gray-600 space-y-1 font-bold">
                          <li>• Codigo (Barcode)</li>
                          <li>• Descripcion</li>
                          <li>• Precio</li>
                        </ul>
                      </div>
                      <div className="bg-white p-4 rounded-2xl border border-blue-100">
                        <h4 className="font-black text-blue-600 text-xs uppercase mb-2">Columnas Opcionales</h4>
                        <ul className="text-xs text-gray-600 space-y-1 font-bold">
                          <li>• Costo, Mayoreo</li>
                          <li>• Departamento</li>
                          <li>• Existencia, Minimo</li>
                        </ul>
                      </div>
                    </div>

                    <label className="block">
                      <div className="bg-blue-600 text-white py-5 rounded-2xl font-black text-xl shadow-[0_8px_0_0_rgba(30,58,138,1)] active:translate-y-1 active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-3">
                        <Upload size={24} /> SELECCIONAR ARCHIVO EXCEL
                      </div>
                      <input 
                        type="file" 
                        accept=".xlsx, .xls"
                        onChange={handleImportExcel}
                        className="hidden" 
                      />
                    </label>
                  </div>

                  {importStatus && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-6 rounded-2xl border-2 flex items-center gap-4 ${
                        importStatus.type === 'success' 
                        ? 'bg-green-50 border-green-200 text-green-700' 
                        : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      {importStatus.type === 'success' ? <CheckCircle2 size={32} /> : <AlertCircle size={32} />}
                      <div className="text-left">
                        <p className="font-black uppercase text-xs tracking-widest mb-1">
                          {importStatus.type === 'success' ? 'Éxito' : 'Error'}
                        </p>
                        <p className="font-bold">{importStatus.message}</p>
                      </div>
                      {importStatus.type === 'success' && (
                        <button 
                          onClick={() => setCurrentView('productos')}
                          className="ml-auto bg-green-600 text-white px-4 py-2 rounded-xl font-black text-sm"
                        >
                          VER PRODUCTOS
                        </button>
                      )}
                    </motion.div>
                  )}

                  <div className="pt-4">
                    <button 
                      onClick={() => {
                        const template = [
                          {
                            Codigo: '123456',
                            Descripcion: 'Producto Ejemplo',
                            Tipo: 'Unidad',
                            Costo: 50,
                            Precio: 100,
                            Mayoreo: 90,
                            Departamento: 'General',
                            Existencia: 100,
                            Minimo: 10
                          }
                        ];
                        const ws = XLSX.utils.json_to_sheet(template);
                        const wb = XLSX.utils.book_new();
                        XLSX.utils.book_append_sheet(wb, ws, "Plantilla");
                        XLSX.writeFile(wb, "Plantilla_Importacion_Productos.xlsx");
                      }}
                      className="text-blue-600 font-black text-sm uppercase tracking-widest hover:underline flex items-center justify-center gap-2 mx-auto"
                    >
                      <Download size={16} /> Descargar Plantilla de Ejemplo
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
        ) : currentView === 'clientes' ? (
          <motion.div
            key="clientes-view"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full bg-white rounded-[2.5rem] shadow-2xl border-4 border-red-600 overflow-hidden"
          >
              {/* Header */}
              <div className="bg-gradient-to-r from-red-600 to-red-800 p-6 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setCurrentView('ventas')}
                    className="bg-white/20 hover:bg-white/30 text-white px-3.5 py-2 rounded-xl text-xs uppercase font-black transition-all border border-white/30 hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-sm"
                    title="Volver a Ventas"
                  >
                    <ArrowLeft size={16} />
                    <span>Volver a Ventas</span>
                  </button>
                  <Users size={32} />
                  <h2 className="text-3xl font-black uppercase italic tracking-tighter">Gestión de Clientes</h2>
                </div>
                <button 
                  onClick={() => setCurrentView('ventas')}
                  className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition-colors cursor-pointer"
                  title="Cerrar"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="p-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Formulario */}
                  <div className="lg:col-span-1 bg-red-50 p-8 rounded-[2rem] border-2 border-red-100">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2 uppercase">
                        {editingCustomer ? <Edit2 className="text-red-600" /> : <Plus className="text-red-600" />}
                        {editingCustomer ? 'Editar Cliente' : 'Nuevo Cliente'}
                      </h3>
                      {editingCustomer && (
                        <button 
                          onClick={() => {
                            setEditingCustomer(null);
                            setCustomerForm({ name: '', phone: '', email: '', rnc: '', discountPercentage: 0, address: '' });
                          }}
                          className="text-red-500 font-black text-[10px] uppercase hover:underline"
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="font-black text-gray-700 uppercase text-[10px] tracking-widest">Nombre Completo</label>
                        <input 
                          type="text"
                          value={customerForm.name || ''}
                          onChange={(e) => setCustomerForm({...customerForm, name: e.target.value})}
                          placeholder="Juan Pérez"
                          className="w-full bg-white border-2 border-red-100 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-red-400 transition-colors"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-black text-gray-700 uppercase text-[10px] tracking-widest">Teléfono</label>
                        <input 
                          type="text"
                          value={customerForm.phone || ''}
                          onChange={(e) => setCustomerForm({...customerForm, phone: e.target.value})}
                          placeholder="809-000-0000"
                          className="w-full bg-white border-2 border-red-100 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-red-400 transition-colors"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-black text-gray-700 uppercase text-[10px] tracking-widest">Email</label>
                        <input 
                          type="email"
                          value={customerForm.email || ''}
                          onChange={(e) => setCustomerForm({...customerForm, email: e.target.value})}
                          placeholder="juan@ejemplo.com"
                          className="w-full bg-white border-2 border-red-100 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-red-400 transition-colors"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-black text-gray-700 uppercase text-[10px] tracking-widest">{taxIdLabel} (Opcional)</label>
                        <input 
                          type="text"
                          value={customerForm.rnc || ''}
                          onChange={(e) => setCustomerForm({...customerForm, rnc: e.target.value})}
                          placeholder="131-XXXXX-X"
                          className="w-full bg-white border-2 border-red-100 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-red-400 transition-colors"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-black text-gray-700 uppercase text-[10px] tracking-widest">Descuento Preferencial (%)</label>
                        <div className="relative">
                          <input 
                            type="number"
                            value={customerForm.discountPercentage || ''}
                            onChange={(e) => setCustomerForm({...customerForm, discountPercentage: Math.max(0, parseFloat(e.target.value) || 0)})}
                            placeholder="0"
                            className="w-full bg-white border-2 border-red-100 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-red-400 transition-colors"
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 font-black text-red-300">%</span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="font-black text-gray-700 uppercase text-[10px] tracking-widest">Dirección</label>
                        <textarea 
                          value={customerForm.address || ''}
                          onChange={(e) => setCustomerForm({...customerForm, address: e.target.value})}
                          placeholder="Calle Principal #123..."
                          rows={2}
                          className="w-full bg-white border-2 border-red-100 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-red-400 transition-colors resize-none"
                        />
                      </div>

                      <button 
                        onClick={() => {
                          if (!customerForm.name) {
                            showMessage('El nombre es obligatorio', 'error');
                            return;
                          }
                          
                          if (editingCustomer) {
                            const updatedCustomer = { ...editingCustomer, ...customerForm };
                            setCustomersList(prev => prev.map(c => 
                              c.id === editingCustomer.id ? updatedCustomer : c
                            ));
                            cloudSync.saveCustomer(updatedCustomer);
                            setEditingCustomer(null);
                            showMessage('Cliente actualizado con éxito', 'success');
                          } else {
                            const newCustomer: Customer = {
                              id: Date.now(),
                              ...customerForm,
                              points: 0,
                              balance: 0,
                              createdAt: new Date().toISOString()
                            };
                            setCustomersList(prev => [...prev, newCustomer]);
                            cloudSync.saveCustomer(newCustomer);
                            showMessage('Cliente registrado con éxito', 'success');
                          }
                          setCustomerForm({ name: '', phone: '', email: '', rnc: '', discountPercentage: 0, address: '' });
                        }}
                        className="w-full bg-red-600 text-white py-4 rounded-xl font-black text-lg shadow-[0_4px_0_0_rgba(153,27,27,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 mt-4"
                      >
                        <Save size={20} /> {editingCustomer ? 'GUARDAR CAMBIOS' : 'REGISTRAR CLIENTE'}
                      </button>
                    </div>
                  </div>

                  {/* Listado */}
                  <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2 uppercase">
                        <ClipboardList className="text-red-600" /> Cartera de Clientes
                      </h3>
                      <span className="bg-red-100 text-red-700 px-4 py-1 rounded-full font-black text-xs">
                        {customersList.length} CLIENTES
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                      {customersList.length === 0 ? (
                        <div className="col-span-full bg-gray-50 border-2 border-dashed border-gray-200 rounded-3xl p-12 text-center">
                          <Users size={48} className="text-gray-300 mx-auto mb-4" />
                          <p className="text-gray-400 font-bold italic">No hay clientes registrados aún</p>
                        </div>
                      ) : (
                        customersList.map((customer) => (
                          <motion.div 
                            layout
                            key={customer.id}
                            className="bg-white border-2 border-gray-100 rounded-3xl p-5 hover:border-red-200 transition-colors shadow-sm group relative"
                          >
                            <div className="absolute top-4 right-4 flex gap-2">
                              <button 
                                onClick={() => {
                                  setEditingCustomer(customer);
                                  setCustomerForm({
                                    name: customer.name,
                                    phone: customer.phone,
                                    email: customer.email,
                                    rnc: customer.rnc || '',
                                    discountPercentage: customer.discountPercentage || 0,
                                    address: customer.address
                                  });
                                  // Scroll to top of form on mobile
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="text-gray-300 hover:text-blue-500 transition-colors"
                                title="Editar Cliente"
                              >
                                <Pencil size={18} />
                              </button>
                              <button 
                                onClick={() => {
                                  setConfirmDialog({
                                    text: '¿Eliminar este cliente?',
                                    onConfirm: () => {
                                      setCustomersList(prev => prev.filter(c => c.id !== customer.id));
                                      cloudSync.deleteCustomer(customer.id);
                                      if (editingCustomer?.id === customer.id) {
                                        setEditingCustomer(null);
                                        setCustomerForm({ name: '', phone: '', email: '', rnc: '', discountPercentage: 0, address: '' });
                                      }
                                      showMessage('Cliente eliminado', 'success');
                                    }
                                  });
                                }}
                                className="text-gray-300 hover:text-red-500 transition-colors"
                                title="Eliminar Cliente"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>

                            <div className="flex items-center gap-4 mb-4">
                              <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center text-red-600">
                                <User size={24} />
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-black text-gray-800 truncate pr-8">{customer.name}</h4>
                                <p className="text-xs text-gray-400 font-bold uppercase tracking-tighter">ID: {customer.id}</p>
                              </div>
                            </div>

                            <div className="space-y-2 mb-4">
                              <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
                                <ArrowRight size={14} className="text-red-400" />
                                <span>{customer.phone || 'Sin teléfono'}</span>
                              </div>
                              <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
                                <ArrowRight size={14} className="text-red-400" />
                                <span className="truncate">{customer.email || 'Sin email'}</span>
                              </div>
                              {customer.rnc && (
                                <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
                                  <ArrowRight size={14} className="text-red-400" />
                                  <span className="font-black">{taxIdLabel}: {customer.rnc}</span>
                                </div>
                              )}
                              {customer.discountPercentage && customer.discountPercentage > 0 && (
                                <div className="flex items-center gap-2 text-sm text-green-600 font-black">
                                  <Star size={14} className="text-green-500 fill-green-500" />
                                  <span>DESC. PREFERENCIAL: {customer.discountPercentage}%</span>
                                </div>
                              )}
                            </div>

                            <div className="pt-4 border-t border-gray-50 flex flex-col gap-3">
                              <div className="flex justify-between items-center">
                                <div className="flex items-center gap-1">
                                  <Star size={14} className="text-yellow-500 fill-yellow-500" />
                                  <span className="text-xs font-black text-gray-700">{customer.points} Puntos</span>
                                </div>
                                <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${customer.balance > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                  Saldo: ${customer.balance?.toFixed(2) || '0.00'}
                                </div>
                              </div>
                              
                              {customer.balance > 0 && (
                                <button 
                                  onClick={() => {
                                    showMessage('Para registrar un abono, por favor contacte al administrador.', 'info');
                                  }}
                                  className="w-full bg-green-600 text-white py-2 rounded-xl font-black text-xs hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                                >
                                  <Banknote size={14} /> REGISTRAR ABONO
                                </button>
                              )}
                              
                              <div className="text-center">
                                <span className="text-[10px] font-bold text-gray-300 italic">
                                  Registrado: {new Date(customer.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : currentView === 'ventas_periodo' ? (
            <motion.div
              key="ventas-periodo-view"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full bg-white rounded-[2.5rem] shadow-2xl border-4 border-yellow-400 overflow-hidden"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-yellow-500 to-orange-500 p-6 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setCurrentView('productos')}
                    className="bg-white/20 hover:bg-white/30 text-white px-3.5 py-2 rounded-xl text-xs uppercase font-black transition-all border border-white/30 hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-sm"
                    title="Volver a Productos"
                  >
                    <ArrowLeft size={16} />
                    <span>Volver a Productos</span>
                  </button>
                  <BarChart3 size={32} />
                  <h2 className="text-3xl font-black uppercase italic tracking-tighter">Ventas por Periodo</h2>
                </div>
                <button 
                  onClick={() => setCurrentView('productos')}
                  className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition-colors cursor-pointer"
                  title="Cerrar"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="p-8">
                {/* Filtros */}
                <div className="bg-yellow-50 p-6 rounded-3xl border-2 border-yellow-200 mb-8 flex flex-col md:flex-row items-end gap-6">
                  <div className="flex-1 space-y-2">
                    <label className="font-black text-gray-700 uppercase text-xs tracking-widest">Fecha Inicio</label>
                    <input 
                      type="date"
                      value={salesStartDate}
                      onChange={(e) => setSalesStartDate(e.target.value)}
                      className="w-full bg-white border-2 border-yellow-200 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="font-black text-gray-700 uppercase text-xs tracking-widest">Fecha Fin</label>
                    <input 
                      type="date"
                      value={salesEndDate}
                      onChange={(e) => setSalesEndDate(e.target.value)}
                      className="w-full bg-white border-2 border-yellow-200 rounded-xl p-3 font-bold text-gray-700 outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>
                  <div className="flex-1 space-y-2 min-w-[220px]">
                    <label className="font-black text-gray-700 uppercase text-xs tracking-widest">Filtrar por Producto</label>
                    <div className="relative flex items-center">
                      <select
                        value={selectedProductFilterId}
                        onChange={(e) => setSelectedProductFilterId(e.target.value)}
                        className="w-full bg-white border-2 border-yellow-200 rounded-xl p-3 pr-10 font-bold text-gray-700 outline-none focus:border-yellow-400 transition-colors appearance-none cursor-pointer"
                      >
                        <option value="">-- Todos los Productos --</option>
                        {productsList.map((prod: any) => (
                          <option key={prod.id} value={prod.id.toString()}>
                            {prod.name} {prod.sku || prod.barcode ? `(${prod.sku || prod.barcode})` : ''}
                          </option>
                        ))}
                      </select>
                      <span className="absolute right-3 text-gray-400 pointer-events-none">
                        <ChevronDown size={18} />
                      </span>
                      {selectedProductFilterId && (
                        <button
                          type="button"
                          onClick={() => setSelectedProductFilterId('')}
                          className="absolute right-8 text-gray-400 hover:text-red-500 transition-colors p-1"
                          title="Limpiar filtro"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => {
                        const filteredSales = salesHistory.filter((sale: any) => {
                          const saleDate = sale.date.split('T')[0];
                          const dateMatch = saleDate >= salesStartDate && saleDate <= salesEndDate;
                          if (!dateMatch) return false;
                          if (!selectedProductFilterId) return true;
                          return sale.items.some((i: any) => i.id.toString() === selectedProductFilterId.toString());
                        });

                        if (filteredSales.length === 0) {
                          showMessage('No hay ventas con los filtros seleccionados en este periodo', 'info');
                          return;
                        }

                        const worksheet = XLSX.utils.json_to_sheet(filteredSales.map((s: any) => ({
                          ID: s.id,
                          Fecha: s.date,
                          Subtotal: s.subtotal || s.total,
                          Propina: s.tipAmount || 0,
                          Total: s.total,
                          Metodo: s.paymentMethod,
                          Cliente: customersList.find(c => c.id === s.customerId)?.name || 'Venta Mostrador',
                          Items: s.items.map((i: any) => `${i.name} (x${i.quantity})`).join(', ')
                        })));
                        const workbook = XLSX.utils.book_new();
                        XLSX.utils.book_append_sheet(workbook, worksheet, "Ventas");

                        const activeFilteredProduct = productsList.find(p => p.id.toString() === selectedProductFilterId.toString());
                        const filename = activeFilteredProduct 
                          ? `Reporte_Ventas_${salesStartDate}_a_${salesEndDate}_${activeFilteredProduct.name.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`
                          : `Reporte_Ventas_${salesStartDate}_a_${salesEndDate}.xlsx`;

                        XLSX.writeFile(workbook, filename);
                      }}
                      className="bg-green-600 text-white px-6 py-3 rounded-xl font-black flex items-center gap-2 hover:bg-green-700 transition-colors shadow-lg"
                    >
                      <FileUp size={20} /> EXCEL
                    </button>
                    <button 
                      onClick={handlePrintSalesReport}
                      className="bg-blue-600 text-white px-6 py-3 rounded-xl font-black flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-lg"
                    >
                      <Printer size={20} /> IMPRIMIR
                    </button>
                  </div>
                </div>

                {/* Tabla de Resultados */}
                <div className="overflow-x-auto rounded-3xl border-2 border-gray-100">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 text-gray-400 text-xs uppercase tracking-widest font-black">
                        <th className="p-4">ID Venta</th>
                        <th className="p-4">Fecha / Hora</th>
                        <th className="p-4">Productos</th>
                        <th className="p-4">Cliente</th>
                        <th className="p-4">Propina</th>
                        <th className="p-4">Método</th>
                        <th className="p-4 text-right">Total</th>
                        <th className="p-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {salesHistory
                        .filter((sale: any) => {
                          const saleDate = sale.date.split('T')[0];
                          const dateMatch = saleDate >= salesStartDate && saleDate <= salesEndDate;
                          if (!dateMatch) return false;
                          if (!selectedProductFilterId) return true;
                          return sale.items.some((i: any) => i.id.toString() === selectedProductFilterId.toString());
                        })
                        .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
                        .map((sale: any) => {
                          const matchedItem = selectedProductFilterId 
                            ? sale.items.find((i: any) => i.id.toString() === selectedProductFilterId.toString())
                            : null;
                          return (
                            <tr key={sale.id} className="hover:bg-yellow-50 transition-colors group">
                              <td className="p-4 font-mono text-xs text-gray-400">#{sale.id.toString().slice(-6)}</td>
                              <td className="p-4">
                                <div className="font-bold text-gray-700">{new Date(sale.date).toLocaleDateString()}</div>
                                <div className="text-xs text-gray-400">{new Date(sale.date).toLocaleTimeString()}</div>
                              </td>
                              <td className="p-4">
                                <div className="max-w-xs truncate font-medium text-gray-600">
                                  {sale.items.map((i: any) => i.name).join(', ')}
                                </div>
                                <div className="text-xs text-gray-400">{sale.items.length} artículos</div>
                                {matchedItem && (
                                  <div className="mt-1.5 flex items-center gap-1.5 text-xs font-black text-rose-600 bg-rose-50 px-2 py-1 rounded-lg w-fit border border-rose-100">
                                    <Package size={12} /> {matchedItem.name} ({matchedItem.quantity} ud.) - ${ (matchedItem.price * matchedItem.quantity).toFixed(2) }
                                  </div>
                                )}
                                {sale.note && (
                                  <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-md w-fit border border-yellow-100 italic">
                                    <FileText size={10} /> {sale.note}
                                  </div>
                                )}
                              </td>
                            <td className="p-4">
                              <div className="font-bold text-gray-700 uppercase text-xs">
                                {customersList.find(c => c.id === sale.customerId)?.name || 'Mostrador'}
                              </div>
                              {customersList.find(c => c.id === sale.customerId)?.rnc && (
                                <div className="text-[10px] text-gray-400">{taxIdLabel}: {customersList.find(c => c.id === sale.customerId)?.rnc}</div>
                              )}
                            </td>
                            <td className="p-4">
                              {sale.tipAmount > 0 ? (
                                <div className="text-xs font-bold text-yellow-600">+${sale.tipAmount.toFixed(2)}</div>
                              ) : (
                                <span className="text-gray-300 text-xs">-</span>
                              )}
                            </td>
                            <td className="p-4">
                              <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                                (sale.paymentMethod || sale.method) === 'efectivo' ? 'bg-green-100 text-green-700' : 
                                (sale.paymentMethod || sale.method) === 'tarjeta' ? 'bg-blue-100 text-blue-700' :
                                (sale.paymentMethod || sale.method) === 'transferencia' ? 'bg-purple-100 text-purple-700' :
                                (sale.paymentMethod || sale.method) === 'dolares' ? 'bg-emerald-100 text-emerald-700' :
                                'bg-gray-100 text-gray-700'
                              }`}>
                                {sale.paymentMethod || sale.method}
                              </span>
                              {sale.transferInfo && (
                                <div className="text-[9px] font-bold text-purple-600 mt-1 uppercase italic leading-tight">
                                  {sale.transferInfo.bank}
                                  {sale.transferInfo.reference && ` | Ref: ${sale.transferInfo.reference}`}
                                </div>
                              )}
                              {sale.cardInfo && (
                                <div className="text-[9px] font-bold text-blue-600 mt-1 uppercase italic leading-tight">
                                  Ref: {sale.cardInfo.reference}
                                </div>
                              )}
                              {sale.usdInfo && (
                                <div className="text-[9px] font-bold text-emerald-600 mt-1 italic leading-tight">
                                  Tasa: {sale.usdInfo.rate.toFixed(2)} | Recibido: ${sale.usdInfo.received.toFixed(2)} USD
                                </div>
                              )}
                            </td>
                            <td className="p-4 text-right font-black text-gray-800 text-lg">
                              ${sale.total.toFixed(2)}
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button 
                                  onClick={() => handleSendWhatsApp(sale)}
                                  className="text-gray-400 hover:text-green-600 transition-colors p-2"
                                  title="Enviar por WhatsApp"
                                >
                                  <MessageCircle size={18} />
                                </button>
                                <button 
                                  onClick={() => handlePrintReceipt(sale)}
                                  className="text-gray-400 hover:text-blue-600 transition-colors p-2"
                                  title="Re-imprimir Ticket"
                                >
                                  <Printer size={18} />
                                </button>
                                <button 
                                  onClick={() => handleDownloadInvoicePDF(sale)}
                                  className="text-gray-400 hover:text-purple-600 transition-colors p-2"
                                  title="Descargar Factura PDF"
                                >
                                  <FileText size={18} />
                                </button>
                                <button 
                                  onClick={() => {
                                    setEditingSale(sale);
                                    setSaleEditForm({
                                      paymentMethod: sale.paymentMethod || sale.method || 'efectivo',
                                      notes: sale.notes || ''
                                    });
                                  }}
                                  className="text-gray-400 hover:text-orange-600 transition-colors p-2"
                                  title="Editar Detalles"
                                >
                                  <Edit2 size={18} />
                                </button>
                                {(currentUser?.role === 'admin' || currentUser?.permissions.canDeleteSales) && (
                                  <button 
                                    onClick={() => {
                                      setConfirmDialog({
                                        text: '¿Está seguro de que desea anular esta venta? Esta acción no se puede deshacer.',
                                        onConfirm: () => {
                                          setSalesHistory(prev => prev.filter(s => s.id !== sale.id));
                                          cloudSync.deleteSale(sale.id);
                                          showMessage('Venta anulada correctamente', 'success');
                                        }
                                      });
                                    }}
                                    className="text-gray-400 hover:text-red-500 transition-colors p-2"
                                    title="Anular Venta"
                                  >
                                    <Trash2 size={18} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Resumen */}
                <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="bg-gray-50 p-6 rounded-3xl border-2 border-gray-100">
                    <div className="text-gray-400 text-xs font-black uppercase tracking-widest mb-2">
                      {selectedProductFilterId ? 'Transacciones con Prod.' : 'Total Ventas'}
                    </div>
                    <div className="text-3xl font-black text-gray-800">
                      {selectedProductFilterId ? (
                        salesHistory.filter((sale: any) => {
                          const saleDate = sale.date.split('T')[0];
                          const dateMatch = saleDate >= salesStartDate && saleDate <= salesEndDate;
                          if (!dateMatch) return false;
                          return sale.items.some((i: any) => i.id.toString() === selectedProductFilterId.toString());
                        }).length
                      ) : (
                        salesHistory.filter((sale: any) => {
                          const saleDate = sale.date.split('T')[0];
                          return saleDate >= salesStartDate && saleDate <= salesEndDate;
                        }).length
                      )}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-6 rounded-3xl border-2 border-gray-100">
                    <div className="text-gray-400 text-xs font-black uppercase tracking-widest mb-2">
                      {selectedProductFilterId ? 'Unidades Vendidas' : 'Total Propinas'}
                    </div>
                    <div className="text-3xl font-black text-yellow-600 font-mono">
                      {selectedProductFilterId ? (
                        salesHistory.filter((sale: any) => {
                          const saleDate = sale.date.split('T')[0];
                          const dateMatch = saleDate >= salesStartDate && saleDate <= salesEndDate;
                          if (!dateMatch) return false;
                          return sale.items.some((i: any) => i.id.toString() === selectedProductFilterId.toString());
                        }).reduce((acc: number, sale: any) => {
                          const matchedItem = sale.items.find((i: any) => i.id.toString() === selectedProductFilterId.toString());
                          return acc + (matchedItem ? matchedItem.quantity : 0);
                        }, 0)
                      ) : (
                        `$${salesHistory.filter((sale: any) => {
                          const saleDate = sale.date.split('T')[0];
                          return saleDate >= salesStartDate && saleDate <= salesEndDate;
                        }).reduce((acc: number, sale: any) => acc + (sale.tipAmount || 0), 0).toFixed(2)}`
                      )}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-6 rounded-3xl border-2 border-gray-100">
                    <div className="text-gray-400 text-xs font-black uppercase tracking-widest mb-2">
                      {selectedProductFilterId ? 'Monto Recaudado Prod.' : 'Monto Total'}
                    </div>
                    <div className="text-3xl font-black text-green-600 font-mono">
                      $
                      {selectedProductFilterId ? (
                        salesHistory.filter((sale: any) => {
                          const saleDate = sale.date.split('T')[0];
                          const dateMatch = saleDate >= salesStartDate && saleDate <= salesEndDate;
                          if (!dateMatch) return false;
                          return sale.items.some((i: any) => i.id.toString() === selectedProductFilterId.toString());
                        }).reduce((acc: number, sale: any) => {
                          const matchedItem = sale.items.find((i: any) => i.id.toString() === selectedProductFilterId.toString());
                          return acc + (matchedItem ? (matchedItem.price * matchedItem.quantity) : 0);
                        }, 0).toFixed(2)
                      ) : (
                        salesHistory.filter((sale: any) => {
                          const saleDate = sale.date.split('T')[0];
                          return saleDate >= salesStartDate && saleDate <= salesEndDate;
                        }).reduce((acc: number, sale: any) => acc + sale.total, 0).toFixed(2)
                      )}
                    </div>
                  </div>
                  <div className="bg-yellow-500 p-6 rounded-3xl border-2 border-yellow-600 shadow-lg">
                    <div className="text-yellow-105 text-xs font-black uppercase tracking-widest mb-2">
                      {selectedProductFilterId ? 'Promedio Unidades / Venta' : 'Promedio por Venta'}
                    </div>
                    <div className="text-3xl font-black text-white font-mono">
                      {selectedProductFilterId ? (
                        (() => {
                          const matchingSales = salesHistory.filter((sale: any) => {
                            const saleDate = sale.date.split('T')[0];
                            const dateMatch = saleDate >= salesStartDate && saleDate <= salesEndDate;
                            if (!dateMatch) return false;
                            return sale.items.some((i: any) => i.id.toString() === selectedProductFilterId.toString());
                          });
                          const totalUnits = matchingSales.reduce((acc: number, sale: any) => {
                            const matchedItem = sale.items.find((i: any) => i.id.toString() === selectedProductFilterId.toString());
                            return acc + (matchedItem ? matchedItem.quantity : 0);
                          }, 0);
                          return (totalUnits / (matchingSales.length || 1)).toFixed(2);
                        })()
                      ) : (
                        `$${(salesHistory.filter((sale: any) => {
                          const saleDate = sale.date.split('T')[0];
                          return saleDate >= salesStartDate && saleDate <= salesEndDate;
                        }).reduce((acc: number, sale: any) => acc + sale.total, 0) / 
                        (salesHistory.filter((sale: any) => {
                          const saleDate = sale.date.split('T')[0];
                          return saleDate >= salesStartDate && saleDate <= salesEndDate;
                        }).length || 1)).toFixed(2)}`
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : currentView === 'corte' ? (
            <motion.div
              key="corte-view"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full bg-white rounded-[2.5rem] shadow-2xl border-4 border-yellow-400 p-8 min-h-[500px] sm:min-h-[600px] flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="flex flex-col gap-4 mb-6 sm:mb-8 bg-gray-50 p-4 sm:p-6 rounded-[1.5rem] sm:rounded-[2rem] border-2 border-gray-100">
                <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 sm:gap-6">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <button 
                      onClick={() => setCurrentView('ventas')}
                      className="bg-yellow-400 hover:bg-yellow-300 text-red-800 p-2.5 sm:px-4 sm:py-3 rounded-2xl flex items-center gap-2 font-black text-xs uppercase tracking-wider border-2 border-red-800 shadow-md hover:scale-105 active:scale-95 transition-all shrink-0 cursor-pointer"
                      title="Volver a Ventas"
                    >
                      <ArrowLeft size={18} />
                      <span className="hidden sm:inline">Volver a Ventas</span>
                    </button>
                    <div className="bg-yellow-400 p-3 sm:p-4 rounded-2xl text-white shadow-lg shrink-0">
                      <Calculator className="w-6 h-6 sm:w-8 sm:h-8" />
                    </div>
                    <div>
                      <h2 className="text-2xl sm:text-4xl font-black text-gray-800 uppercase italic tracking-tighter leading-none">Corte de Caja</h2>
                      <p className="text-gray-400 font-bold uppercase text-[8px] sm:text-[10px] tracking-widest mt-1">Control por turno de trabajo y beneficio real</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full xl:w-auto no-print">
                    <div className="flex-1 min-w-[140px] sm:w-44 bg-white border-2 border-yellow-200 rounded-xl p-2 px-3 sm:px-4 shadow-sm">
                      <label className="block text-[8px] font-black text-yellow-600 uppercase tracking-widest leading-none mb-1">Fecha del Corte</label>
                      <input 
                        type="date"
                        value={corteDate}
                        onChange={(e) => {
                          const nextDate = e.target.value;
                          setCorteDate(nextDate);
                          if (nextDate === getLocalDateString()) {
                            setSelectedShiftFilter('active');
                          } else {
                            const dayClosed = closedShifts.filter(s => s.dateStr === nextDate);
                            setSelectedShiftFilter(dayClosed.length > 0 ? String(dayClosed[0].id) : 'all_day');
                          }
                        }}
                        className="w-full bg-transparent font-black text-sm sm:text-base text-gray-700 outline-none"
                      />
                    </div>
                    <div className="flex-1 min-w-[180px] sm:w-64 bg-white border-2 border-blue-200 rounded-xl p-2 px-3 sm:px-4 shadow-sm">
                      <label className="block text-[8px] font-black text-blue-600 uppercase tracking-widest leading-none mb-1">Rango / Turno</label>
                      <select
                        value={selectedShiftFilter}
                        onChange={(e) => setSelectedShiftFilter(e.target.value)}
                        className="w-full bg-transparent font-black text-xs sm:text-sm text-gray-700 outline-none cursor-pointer"
                      >
                        {corteDate === getLocalDateString() && (
                          <option value="active">Turno Activo ({formatShiftTimeOnly(activeShiftStart)} - Ahora)</option>
                        )}
                        {closedShifts
                          .filter(sh => sh.dateStr === corteDate)
                          .map((sh, idx, arr) => (
                            <option key={sh.id} value={String(sh.id)}>
                              Turno #{arr.length - idx} - {sh.cashier} ({formatShiftTimeOnly(sh.startTime)} - {formatShiftTimeOnly(sh.endTime)})
                            </option>
                          ))}
                        <option value="all_day">Día Completo (00:00 - 23:59)</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                      <button 
                        onClick={() => handleExportCortePDF()}
                        title="Exportar Corte de Caja a formato PDF"
                        className="flex-1 sm:flex-none bg-red-600 text-white px-3 sm:px-4 py-3 sm:py-4 rounded-xl font-black flex items-center justify-center gap-2 hover:bg-red-700 transition-all shadow-[0_4px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none text-xs sm:text-sm cursor-pointer"
                      >
                        <FileText size={18} /> <span className="hidden xs:inline">PDF</span>
                      </button>
                      <button 
                        onClick={handleExportCorteExcel}
                        title="Exportar Corte de Caja a archivo de Microsoft Excel (.xlsx)"
                        className="flex-1 sm:flex-none bg-emerald-600 text-white px-3 sm:px-4 py-3 sm:py-4 rounded-xl font-black flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all shadow-[0_4px_0_0_rgba(5,150,105,1)] active:translate-y-1 active:shadow-none text-xs sm:text-sm cursor-pointer"
                      >
                        <FileSpreadsheet size={18} /> <span className="hidden xs:inline">EXCEL</span>
                      </button>
                      <button 
                        onClick={() => handlePrintCorteDeCaja()}
                        title="Imprimir Corte de Caja en ticketera o impresora estándar"
                        className="flex-1 sm:flex-none bg-blue-600 text-white px-3 sm:px-4 py-3 sm:py-4 rounded-xl font-black flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-[0_4px_0_0_rgba(29,78,216,1)] active:translate-y-1 active:shadow-none text-xs sm:text-sm cursor-pointer"
                      >
                        <Printer size={18} /> <span className="hidden xs:inline">IMPRIMIR</span>
                      </button>
                      <button 
                        onClick={handleOpenFinishShiftModal}
                        title="Finalizar turno actual, descargar/imprimir reporte y reiniciar caja para el siguiente cajero"
                        className="flex-1 sm:flex-none bg-purple-600 text-white px-3 sm:px-4 py-3 sm:py-4 rounded-xl font-black flex items-center justify-center gap-2 hover:bg-purple-700 transition-all shadow-[0_4px_0_0_rgba(126,34,206,1)] active:translate-y-1 active:shadow-none text-xs sm:text-sm cursor-pointer"
                      >
                        <Save size={18} /> <span className="hidden xs:inline">FINALIZAR TURNO</span>
                      </button>
                      <button 
                        onClick={() => setCurrentView('ventas')}
                        className="bg-gray-200 text-gray-600 p-3 sm:p-4 rounded-xl hover:bg-gray-300 transition-colors cursor-pointer"
                        title="Cerrar y volver a ventas"
                      >
                        <X size={20} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Barra de Horario Exacto del Corte */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white border-2 border-yellow-200 rounded-2xl p-3 sm:px-5 text-xs">
                  <div className="flex items-center gap-2.5">
                    <User size={16} className="text-red-600 shrink-0" />
                    <div className="min-w-0">
                      <span className="block text-[9px] font-black uppercase text-gray-400 tracking-widest">Cajero en Turno</span>
                      <span className="font-black text-gray-800 uppercase truncate block">{activeCorteReport.cashier}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Clock size={16} className="text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <span className="block text-[9px] font-black uppercase text-gray-400 tracking-widest">Inicio de Turno</span>
                      <span className="font-black text-gray-800 truncate block">{formatShiftDateTime(activeCorteReport.startIso)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 size={16} className="text-green-600 shrink-0" />
                    <div className="min-w-0">
                      <span className="block text-[9px] font-black uppercase text-gray-400 tracking-widest">
                        {activeCorteRange.mode === 'active' ? 'Hora de Corte (En Curso)' : 'Hora de Corte Exacta'}
                      </span>
                      <span className="font-black text-gray-800 truncate block">{formatShiftDateTime(activeCorteReport.endIso)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex-1 grid grid-cols-1 xl:grid-cols-3 gap-8 overflow-y-auto pr-2 custom-scrollbar">
                {/* Resumen de Valores */}
                <div className="xl:col-span-2 space-y-8">
                  
                  {/* Cards de Resumen */}
                  <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
                    <div className="bg-white p-2 sm:p-3 rounded-2xl sm:rounded-3xl border-2 border-gray-100 shadow-sm group hover:border-yellow-400 transition-all">
                      <p className="text-[8px] sm:text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Fondo Inicial</p>
                      <div className="relative group">
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 font-black text-gray-300 group-focus-within:text-yellow-600 transition-colors">$</span>
                        <input 
                          type="number"
                          disabled={activeCorteRange.mode === 'closed'}
                          value={activeCorteRange.mode === 'closed' ? activeCorteReport.initialCash : initialCash}
                          onChange={(e) => setInitialCash(parseFloat(e.target.value) || 0)}
                          className="w-full pl-4 bg-transparent font-black text-lg sm:text-2xl text-gray-800 outline-none focus:text-yellow-600 transition-colors border-b-2 border-transparent focus:border-yellow-200 disabled:opacity-60"
                          placeholder="0.00"
                        />
                      </div>
                      <p className="text-[7px] sm:text-[8px] font-bold text-gray-300 uppercase mt-1">Efectivo en base</p>
                    </div>
                    <div className="bg-green-50 p-2 sm:p-3 rounded-2xl sm:rounded-3xl border-2 border-green-200 shadow-sm relative overflow-hidden">
                      <p className="text-[8px] sm:text-[10px] font-black text-green-600 uppercase tracking-widest mb-1 truncate" title="Efectivo Neto">Efectivo Neto</p>
                      <p className="text-lg md:text-2xl font-black text-green-700 truncate" title={`$${dailySummary.cash.toFixed(2)}`}>
                        ${dailySummary.cash.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </p>
                      <p className="text-[8px] sm:text-[9px] font-bold text-green-500 uppercase mt-1 flex items-center gap-1 truncate">
                        <ArrowUpCircle size={10} /> Ingresos - Gastos
                      </p>
                    </div>
                    <div className="bg-blue-50 p-2 sm:p-3 rounded-2xl sm:rounded-3xl border-2 border-blue-200 shadow-sm">
                      <p className="text-[8px] sm:text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1 truncate" title="Bancos / Tarjetas">Bancos / Tarjetas</p>
                      <p className="text-lg md:text-2xl font-black text-blue-700 truncate" title={`$${(dailySummary.card + dailySummary.transfer).toFixed(2)}`}>
                        ${(dailySummary.card + dailySummary.transfer).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </p>
                      <p className="text-[8px] sm:text-[9px] font-bold text-blue-400 uppercase mt-1 truncate">No físico en caja</p>
                    </div>
                    <div className="bg-emerald-50 p-2 sm:p-3 rounded-2xl sm:rounded-3xl border-2 border-emerald-200 shadow-sm relative overflow-hidden">
                      <p className="text-[8px] sm:text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1 truncate" title="Ventas USD">Ventas USD</p>
                      <p className="text-lg md:text-2xl font-black text-emerald-700 truncate" title={`$${dailySummary.dolares.toFixed(2)}`}>
                        ${dailySummary.dolares.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </p>
                      <span className="text-[8px] sm:text-[9px] font-bold text-emerald-500 uppercase truncate">Equiv. en Pesos</span>
                      <DollarSign className="absolute -right-2 -bottom-2 text-emerald-100 w-12 h-12 sm:w-16 sm:h-16 rotate-12 opacity-50" />
                    </div>
                    <div className="bg-red-50 p-2 sm:p-3 rounded-2xl sm:rounded-3xl border-2 border-red-200 shadow-sm">
                      <p className="text-[8px] sm:text-[10px] font-black text-red-600 uppercase tracking-widest mb-1 truncate" title="Total Gastos">Total Gastos</p>
                      <p className="text-lg md:text-2xl font-black text-red-700 truncate" title={`-$${dailySummary.expenses.toFixed(2)}`}>
                        -${dailySummary.expenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </p>
                      <p className="text-[8px] sm:text-[9px] font-bold text-red-400 uppercase mt-1 truncate">Salidas registradas</p>
                    </div>
                    <div className="bg-yellow-400 p-2 sm:p-3 rounded-2xl sm:rounded-3xl shadow-xl shadow-yellow-100 relative overflow-hidden border-2 sm:border-4 border-white transform hover:scale-105 transition-transform">
                      <p className="text-[8px] sm:text-[10px] font-black text-yellow-900 uppercase tracking-widest mb-1 relative z-10 truncate" title="Balance de Caja">Balance de Caja</p>
                      <p className="text-xl md:text-2xl font-black text-red-700 relative z-10 leading-none truncate" title={`$${(activeCorteReport.initialCash + dailySummary.cash + dailySummary.dolares).toFixed(2)}`}>
                        ${(activeCorteReport.initialCash + dailySummary.cash + dailySummary.dolares).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </p>
                      <p className="text-[8px] sm:text-[9px] font-black text-red-800 uppercase mt-2 relative z-10 opacity-60 truncate">Total esperado</p>
                      <Zap className="absolute -right-4 -bottom-4 text-white/40 w-16 h-16 sm:w-24 sm:h-24 rotate-12" />
                    </div>
                  </div>

                  {/* Panel de Ganancias */}
                  <div className="bg-white rounded-[2rem] border-2 border-gray-100 p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                      <div className="flex items-center gap-2">
                        <div className="bg-blue-100 p-2 rounded-xl text-blue-600">
                          <TrendingUp size={20} />
                        </div>
                        <div>
                          <h3 className="font-black text-gray-700 uppercase tracking-widest text-xs">Reporte de Ganancias (Beneficio Neto)</h3>
                          <p className="text-[10px] font-bold text-gray-400 uppercase mt-0.5">
                            Turno: {activeCorteReport.cashier} ({formatShiftTimeOnly(activeCorteReport.startIso)} - {formatShiftTimeOnly(activeCorteReport.endIso)})
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-green-700 bg-green-50 border border-green-200 px-3 py-1 rounded-lg">
                        {activeCorteReport.validSalesCount} Facturas Válidas
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                      {[
                        {
                          label: activeCorteRange.mode === 'active'
                            ? 'Hoy (Turno Actual)'
                            : activeCorteRange.mode === 'closed'
                              ? 'Turno Seleccionado'
                              : 'Día Seleccionado',
                          val: profitStats.diario,
                          color: 'text-green-600',
                          bg: 'bg-green-50 border-green-300',
                          sub: `${formatShiftTimeOnly(activeCorteReport.startIso)} - ${formatShiftTimeOnly(activeCorteReport.endIso)}`
                        },
                        { label: '7 Días', val: profitStats.semanal, color: 'text-blue-600', bg: 'bg-blue-50 border-transparent' },
                        { label: '15 Días', val: profitStats.quincenal, color: 'text-indigo-600', bg: 'bg-indigo-50 border-transparent' },
                        { label: 'Mensual', val: profitStats.mensual, color: 'text-purple-600', bg: 'bg-purple-50 border-transparent' },
                        { label: 'Anual', val: profitStats.anual, color: 'text-orange-600', bg: 'bg-orange-50 border-transparent' },
                      ].map((stat, i) => (
                        <div key={i} className={`${stat.bg} p-3 sm:p-4 rounded-xl sm:rounded-2xl border-2 hover:border-gray-200 transition-all text-center min-w-0`}>
                          <p className="text-[8px] sm:text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1 truncate">{stat.label}</p>
                          <p className={`text-sm sm:text-lg md:text-xl font-black ${stat.color} truncate`} title={`$${stat.val.toFixed(2)}`}>
                            ${stat.val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                          {stat.sub && (
                            <p className="text-[8px] font-bold text-green-700/80 uppercase mt-1 truncate">{stat.sub}</p>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 bg-gray-50 p-3 rounded-2xl border border-gray-100 text-xs">
                      <div>
                        <span className="block text-[9px] font-black uppercase text-gray-400">Facturado Turno</span>
                        <span className="font-black text-gray-800">${activeCorteReport.profitMetrics.collectedSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] font-black uppercase text-gray-400">Costo Mercancía</span>
                        <span className="font-black text-red-600">-${activeCorteReport.profitMetrics.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] font-black uppercase text-gray-400">Descuentos</span>
                        <span className="font-black text-orange-600">-${activeCorteReport.profitMetrics.discounts.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] font-black uppercase text-gray-400">Ganancia Real Turno</span>
                        <span className="font-black text-green-700">${activeCorteReport.profitMetrics.netProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>

                    <p className="mt-3 text-[9px] font-bold text-gray-400 uppercase italic opacity-75">
                      * Calculado con ventas válidas (sin canceladas ni devueltas) dentro del rango horario del turno: precio de venta menos costo de compra y descuentos.
                    </p>
                  </div>

                  {/* Ventas por Departamento */}
                  <div className="bg-white rounded-[2rem] border-2 border-gray-100 p-6 shadow-sm">
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-2">
                        <div className="bg-yellow-105 p-2 rounded-xl text-yellow-600">
                          <Tag size={20} />
                        </div>
                        <h3 className="font-black text-gray-700 uppercase tracking-widest text-xs">Ventas por Departamento / Categoría</h3>
                      </div>
                      <span className="bg-yellow-50 text-yellow-700 border border-yellow-200 px-3 py-1 rounded-full text-[10px] font-black uppercase">
                        {departmentSalesSummary.length} Departamentos
                      </span>
                    </div>

                    {departmentSalesSummary.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {departmentSalesSummary.map((dept, i) => {
                          const totalSalesAll = departmentSalesSummary.reduce((acc, d) => acc + d.totalSales, 0);
                          const percentage = totalSalesAll > 0 ? (dept.totalSales / totalSalesAll) * 100 : 0;
                          return (
                            <div key={i} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 hover:border-yellow-300 transition-all">
                              <div className="flex justify-between items-start mb-1">
                                <div>
                                  <span className="font-black text-gray-800 text-sm uppercase">{dept.name}</span>
                                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wide mt-0.5">{dept.totalQty} unidades vendidas</p>
                                </div>
                                <div className="text-right">
                                  <span className="font-black text-gray-900 text-base block">${dept.totalSales.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                  <span className="text-[10px] text-yellow-600 font-bold uppercase">{percentage.toFixed(1)}% del total</span>
                                </div>
                              </div>
                              {/* progress bar */}
                              <div className="w-full bg-gray-200 h-2 rounded-full mt-3 overflow-hidden">
                                <div 
                                  className="bg-yellow-500 h-full rounded-full transition-all duration-500" 
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-8 text-center text-gray-400 uppercase tracking-widest text-xs font-black">
                        No hay ventas registradas en departamentos para este día
                      </div>
                    )}
                  </div>

                  {/* Servicios por Personal de Trabajo (Turnos) */}
                  <div className="bg-white rounded-[2rem] border-2 border-gray-100 p-6 shadow-sm">
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-2">
                        <div className="bg-blue-100 p-2 rounded-xl text-blue-600">
                          <Users size={20} />
                        </div>
                        <h3 className="font-black text-gray-700 uppercase tracking-widest text-xs">Servicios por Personal de Trabajo (Turnos)</h3>
                      </div>
                      <span className="bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-full text-[10px] font-black uppercase">
                        {employeeTurnosSummary.length} Activos
                      </span>
                    </div>

                    {employeeTurnosSummary.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {employeeTurnosSummary.map((emp, i) => {
                          const maxTurnsObj = [...employeeTurnosSummary].sort((a,b) => b.totalTurns - a.totalTurns)[0];
                          const maxTurns = maxTurnsObj ? maxTurnsObj.totalTurns : 1;
                          const turnPercentage = (emp.totalTurns / maxTurns) * 100;
                          
                          const foundEmpInfo = (employeesList || []).find(e => e.name.toLowerCase().trim() === emp.name.toLowerCase().trim());

                          return (
                            <div key={i} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 hover:border-blue-300 transition-all flex flex-col justify-between">
                              <div>
                                <div className="flex justify-between items-start gap-3">
                                  <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 border-2 border-white bg-gray-200 flex items-center justify-center shadow-sm">
                                      {foundEmpInfo?.photo ? (
                                        <img src={foundEmpInfo.photo} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                      ) : (
                                        <span className="font-black text-sm text-blue-700 bg-blue-50 w-full h-full flex items-center justify-center uppercase">
                                          {emp.name.split(' ').map((n: string) => n[0]).slice(0, 2).join('')}
                                        </span>
                                      )}
                                    </div>
                                    <div>
                                      <span className="font-black text-gray-800 text-sm uppercase leading-tight block">{emp.name}</span>
                                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                                        {foundEmpInfo?.area || 'Personal'}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <span className="bg-blue-100 text-blue-800 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide block mb-1">
                                      {emp.totalTurns} {emp.totalTurns === 1 ? 'Turno' : 'Turnos'}
                                    </span>
                                    <span className="font-black text-gray-950 text-xs block">
                                      Total: ${emp.totalSales.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </span>
                                  </div>
                                </div>

                                <div className="mt-4 space-y-1.5 border-t border-gray-100 pt-3">
                                  <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest block mb-1">Servicios / Productos Prestados:</span>
                                  <div className="flex flex-wrap gap-1">
                                    {emp.items.map((item: any, idx: number) => (
                                      <span key={idx} className="bg-white border border-gray-200 text-gray-700 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase flex items-center gap-1">
                                        {item.name} <span className="bg-blue-50 text-blue-700 rounded-md px-1 text-[9px] font-black">x{item.qty}</span>
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              <div className="mt-4">
                                <div className="flex justify-between items-center text-[8px] font-black uppercase text-gray-400 tracking-wider mb-1">
                                  <span>Rendimiento diario</span>
                                  <span className="text-blue-600">{Math.round(turnPercentage)}%</span>
                                </div>
                                <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                                  <div 
                                    className="bg-blue-500 h-full rounded-full transition-all duration-500" 
                                    style={{ width: `${turnPercentage}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-8 text-center text-gray-400 uppercase tracking-widest text-xs font-black bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                        No hay servicios o turnos asignados a personal en este día
                      </div>
                    )}
                  </div>

                  {/* Listado de Movimientos del Turno / Rango */}
                  <div className="bg-white rounded-[2rem] border-2 border-gray-100 overflow-hidden">
                    <div className="bg-gray-50 p-4 border-b-2 border-gray-100 flex justify-between items-center">
                      <h3 className="font-black text-gray-700 uppercase tracking-widest text-xs">
                        Movimientos ({formatShiftTimeOnly(activeCorteReport.startIso)} - {formatShiftTimeOnly(activeCorteReport.endIso)})
                      </h3>
                      <span className="bg-white px-3 py-1 rounded-full text-[10px] font-black text-gray-400 border border-gray-200 uppercase">
                        {dailyTransactions.length} Transacciones
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-50/50 sticky top-0 bg-white z-10">
                            <th className="p-4">Hora</th>
                            <th className="p-4">Tipo / Concepto</th>
                            <th className="p-4">Cliente</th>
                            <th className="p-4">Método</th>
                            <th className="p-4 text-right">Monto</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {dailyTransactions.length > 0 ? dailyTransactions.map((tx: any) => (
                            <tr key={`${tx.type}-${tx.id}`} className="hover:bg-gray-50 transition-colors">
                              <td className="p-4 text-xs font-bold text-gray-400">{new Date(tx.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                              <td className="p-4">
                                <div className="font-black text-gray-700 text-sm truncate max-w-[120px]" title={tx.type}>{tx.type}</div>
                                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-tight truncate max-w-[120px]" title={tx.note}>{tx.note}</div>
                              </td>
                              <td className="p-4 font-bold text-xs text-gray-600 uppercase truncate max-w-[100px]" title={tx.customer}>{tx.customer}</td>
                              <td className="p-4">
                                <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase ${
                                  tx.method === 'efectivo' ? 'bg-green-100 text-green-700' : 
                                  tx.method === 'tarjeta' ? 'bg-blue-100 text-blue-700' : 
                                  tx.method === 'transferencia' ? 'bg-purple-100 text-purple-700' :
                                  'bg-orange-100 text-orange-700'
                                }`}>
                                  {tx.method}
                                </span>
                                {tx.transferInfo && (
                                  <div className="text-[8px] font-bold text-purple-600 mt-0.5 italic leading-none truncate max-w-[100px]">
                                    {tx.transferInfo.bank} | {tx.transferInfo.reference}
                                  </div>
                                )}
                                {tx.cardInfo && (
                                  <div className="text-[8px] font-bold text-blue-600 mt-0.5 italic leading-none truncate max-w-[100px]">
                                    Ref: {tx.cardInfo.reference}
                                  </div>
                                )}
                              </td>
                              <td className="p-4 text-right font-black">
                                <span className={tx.isExpense ? 'text-red-600' : 'text-gray-800'}>
                                  {tx.isExpense ? '-' : ''}${tx.amount.toFixed(2)}
                                </span>
                              </td>
                            </tr>
                          )) : (
                            <tr>
                              <td colSpan={5} className="p-12 text-center py-20">
                                <div className="opacity-10 grayscale flex flex-col items-center">
                                  <History size={64} className="mb-4" />
                                  <p className="font-black uppercase tracking-widest">Sin actividad este día</p>
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Columna 3: Calculadora de Denominaciones */}
                <div className="space-y-6">
                  <div className="bg-gray-800 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden group">
                    <div className="relative z-10">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="bg-white/10 p-3 rounded-2xl text-yellow-400 shadow-lg">
                          <Barcode size={24} />
                        </div>
                        <h3 className="text-xl font-black uppercase italic tracking-tighter">Desglose de Efectivo</h3>
                      </div>

                      <div className="space-y-2 mb-8 h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                        {[
                          { val: 2000, label: 'RD$ 2,000' },
                          { val: 1000, label: 'RD$ 1,000' },
                          { val: 500, label: 'RD$ 500' },
                          { val: 200, label: 'RD$ 200' },
                          { val: 100, label: 'RD$ 100' },
                          { val: 50, label: 'RD$ 50' },
                          { val: 25, label: 'RD$ 25 (M)' },
                          { val: 10, label: 'RD$ 10 (M)' },
                          { val: 5, label: 'RD$ 5 (M)' },
                          { val: 1, label: 'RD$ 1 (M)' },
                        ].map(den => (
                          <div key={den.val} className="flex items-center gap-4 group">
                            <span className="w-20 font-black text-gray-400 text-[10px] uppercase truncate" title={den.label}>{den.label}</span>
                            <div className="flex-1 flex gap-2 min-w-0">
                              <input 
                                type="number"
                                min="0"
                                value={cashDenominations[den.val.toString()] || ''}
                                onChange={(e) => setCashDenominations({
                                  ...cashDenominations,
                                  [den.val.toString()]: parseInt(e.target.value) || 0
                                })}
                                placeholder="0"
                                className="w-full bg-white/10 border-2 border-white/10 rounded-xl p-2 px-4 font-black transition-all focus:border-yellow-400 focus:bg-white/20 outline-none text-sm"
                              />
                            </div>
                            <span className="w-28 text-right font-black text-yellow-400 text-sm truncate" title={`$${((cashDenominations[den.val.toString()] || 0) * den.val).toFixed(2)}`}>
                              ${((cashDenominations[den.val.toString()] || 0) * den.val).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-6 border-t-2 border-white/10 space-y-4">
                        <div className="flex justify-between items-center text-lg gap-4">
                          <span className="font-bold text-gray-400 uppercase text-xs tracking-widest whitespace-nowrap">Total Contado</span>
                          <span className="text-2xl md:text-3xl font-black text-white truncate" title={`$${countedCash.toFixed(2)}`}>
                            ${countedCash.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div className="flex justify-between items-center gap-4">
                          <span className="font-bold text-gray-400 uppercase text-xs tracking-widest whitespace-nowrap">Diferencia</span>
                          {(() => {
                            const diff = countedCash - (activeCorteReport.initialCash + dailySummary.cash);
                            return (
                              <span className={`text-xl md:text-2xl font-black truncate ${diff >= 0 ? (diff === 0 ? 'text-blue-400' : 'text-green-400') : 'text-red-500'}`} title={`$${diff.toFixed(2)}`}>
                                {diff > 0 ? '+' : ''}{diff.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </span>
                            );
                          })()}
                        </div>
                        
                        {countedCash !== (activeCorteReport.initialCash + dailySummary.cash) && (
                          <div className={`p-4 rounded-2xl font-black text-[10px] uppercase text-center flex items-center justify-center gap-2 ${
                            (countedCash - (activeCorteReport.initialCash + dailySummary.cash)) > 0 
                              ? 'bg-green-400/20 text-green-400 border border-green-400/30' 
                              : 'bg-red-500/20 text-red-500 border border-red-500/30'
                          }`}>
                            <AlertTriangle size={14} />
                            {(countedCash - (activeCorteReport.initialCash + dailySummary.cash)) > 0 ? 'Sobran fondos en caja' : 'Faltan fondos en caja'}
                          </div>
                        )}

                        <button 
                          onClick={() => {
                            setCashDenominations({
                              '2000': 0, '1000': 0, '500': 0, '200': 0, '100': 0, '50': 0, '25': 0, '10': 0, '5': 0, '1': 0
                            });
                          }}
                          className="w-full bg-white/5 border-2 border-white/10 hover:bg-white/10 text-white/50 py-3 rounded-xl font-black text-xs transition-all uppercase tracking-widest no-print"
                        >
                          Reiniciar Calculadora
                        </button>
                      </div>
                    </div>
                    <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-400/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                  </div>
                </div>
              </div>
            </motion.div>
          ) : currentView === 'financiamiento' ? (
            <motion.div
              key="financiamiento-view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full bg-white rounded-[2.5rem] shadow-2xl border-4 border-yellow-400 overflow-hidden min-h-[500px] sm:min-h-[700px] flex flex-col"
            >
              <div className="bg-gradient-to-r from-yellow-500 to-orange-500 p-6 sm:p-8 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => {
                      setSelectedFinancingId(null);
                      setSelectedFolderKey(null);
                      setCurrentView('ventas');
                    }}
                    className="bg-white/20 hover:bg-white/30 text-white px-3.5 py-2 rounded-xl text-xs uppercase font-black transition-all border border-white/30 hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                    title="Volver a Ventas"
                  >
                    <ArrowLeft size={16} />
                    <span>Volver a Ventas</span>
                  </button>
                  <div>
                    <h2 className="text-3xl sm:text-4xl font-black uppercase italic tracking-tighter">Gestión de Financiamientos</h2>
                    <p className="font-bold opacity-80 text-xs sm:text-sm">Carpetas individuales por cliente, agrupación de deudas, abonos y saldos</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 self-end sm:self-auto">
                  <div className="bg-white/20 p-3 sm:p-4 rounded-2xl backdrop-blur-sm border border-white/30 text-center min-w-[140px]">
                    <span className="text-[10px] font-black uppercase block opacity-75">Carpetas / Por Cobrar</span>
                    <span className="text-xl sm:text-2xl font-black">
                      {clientFinancingFolders.length} • ${financingsList.reduce((acc, f) => acc + Math.max(0, Number(f.remainingAmount) || 0), 0).toFixed(2)}
                    </span>
                  </div>
                  <button 
                    onClick={() => {
                      setSelectedFinancingId(null);
                      setSelectedFolderKey(null);
                      setCurrentView('ventas');
                    }}
                    className="bg-white/20 hover:bg-white/30 p-2 rounded-xl transition-colors cursor-pointer"
                    title="Cerrar"
                  >
                    <X size={24} />
                  </button>
                </div>
              </div>

              <div className="p-6 sm:p-8 flex-1 flex flex-col overflow-hidden">
                {selectedFinancingId ? (
                  <div className="flex-1 flex flex-col min-h-0">
                    <div className="flex flex-wrap items-center gap-3 mb-6">
                      <button 
                        onClick={() => {
                          setSelectedFinancingId(null);
                          setSingleAbonoAmount('');
                          setSingleAbonoNote('');
                        }}
                        className="flex items-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-red-800 px-4 py-2 rounded-xl font-black text-xs uppercase tracking-wider hover:translate-x-[-4px] transition-transform shadow-md cursor-pointer"
                      >
                        <ArrowLeft size={16} />
                        {selectedFolderKey ? 'Volver a la Carpeta del Cliente' : 'Volver a Financiamientos'}
                      </button>
                      {!selectedFolderKey && (() => {
                        const currentF = financingsList.find(x => x.id === selectedFinancingId);
                        if (!currentF) return null;
                        return (
                          <button
                            onClick={() => openClientFolder(getFinancingFolderKey(currentF))}
                            className="flex items-center gap-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border-2 border-amber-300 px-4 py-2 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer"
                          >
                            <FolderOpen size={16} /> Abrir Carpeta de {currentF.customerName}
                          </button>
                        );
                      })()}
                    </div>

                    {(() => {
                      const f = financingsList.find(x => x.id === selectedFinancingId);
                      if (!f) return null;
                      const isSettled = roundMoney(f.remainingAmount) <= 0.009 || f.status === 'completado';
                      return (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1 min-h-0 overflow-y-auto custom-scrollbar pb-8">
                          {/* Columna Izquierda: Detalles */}
                          <div className="lg:col-span-2 space-y-6">
                            <div className="bg-gray-50 rounded-[2.5rem] p-6 sm:p-8 border-2 border-gray-100">
                               <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
                                  <div className="flex items-center gap-4">
                                     <div className="w-16 h-16 sm:w-20 sm:h-20 bg-yellow-400 rounded-3xl flex items-center justify-center text-white text-3xl font-black shadow-lg">
                                       {f.customerName.charAt(0)}
                                     </div>
                                     <div>
                                        <div className="flex flex-wrap items-center gap-3">
                                          <h3 className="text-2xl sm:text-3xl font-black text-gray-800 uppercase italic tracking-tighter">{f.customerName}</h3>
                                          <button 
                                            onClick={() => {
                                              const customer = customersList.find(c => String(c.id) === String(f.customerId));
                                              if (!customer?.phone) {
                                                showMessage('El cliente no tiene teléfono registrado', 'error');
                                                return;
                                              }
                                              const installmentAmount = f.installmentsCount > 0 ? (f.totalAmount - f.downPayment) / f.installmentsCount : f.remainingAmount;
                                              const message = `Hola ${f.customerName}, le saludamos de Y.G Facturación. Le recordamos su compromiso de pago de su financiamiento:\n\n*Saldo Pendiente:* $${f.remainingAmount.toFixed(2)}\n*Cuota Próxima:* $${installmentAmount.toFixed(2)} (${f.installmentsFrequency})\n\nPuede pasar por la tienda para realizar su abono. ¡Gracias!`;
                                              const phone = customer.phone.replace(/\D/g, '');
                                              window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
                                            }}
                                            className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded-lg flex items-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
                                            title="Enviar recordatorio por WhatsApp"
                                          >
                                            <MessageCircle size={16} />
                                            <span className="text-[10px] font-black uppercase">WhatsApp</span>
                                          </button>
                                        </div>
                                        <p className="text-gray-400 font-bold uppercase text-xs tracking-widest mt-1">
                                          Contrato #{f.id.toString().slice(-6)} • {f.installmentsCount} cuotas ({f.installmentsFrequency})
                                        </p>
                                     </div>
                                  </div>
                                  <div className="text-right">
                                     <span className={`px-5 py-2 rounded-xl text-xs font-black uppercase tracking-widest border-2 inline-block ${
                                       f.status === 'activo' ? 'bg-blue-50 border-blue-200 text-blue-600' : 
                                       f.status === 'completado' ? 'bg-green-50 border-green-200 text-green-600' : 
                                       'bg-red-50 border-red-200 text-red-600'
                                     }`}>
                                       {f.status}
                                     </span>
                                     <p className="mt-2 text-xs font-bold text-gray-400 uppercase tracking-widest">Iniciado: {new Date(f.startDate).toLocaleDateString()}</p>
                                  </div>
                               </div>

                               <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                  <div className="bg-white p-4 rounded-2xl border border-gray-100 text-center">
                                     <span className="text-[10px] font-black text-gray-400 block uppercase mb-1">Monto Total</span>
                                     <span className="text-xl font-black text-gray-800">${f.totalAmount.toFixed(2)}</span>
                                  </div>
                                  <div className="bg-white p-4 rounded-2xl border border-gray-100 text-center">
                                     <span className="text-[10px] font-black text-gray-400 block uppercase mb-1">Enganche</span>
                                     <span className="text-xl font-black text-green-600">${f.downPayment.toFixed(2)}</span>
                                  </div>
                                  <div className="bg-white p-4 rounded-2xl border border-gray-100 text-center">
                                     <span className="text-[10px] font-black text-gray-400 block uppercase mb-1">Monto Pagado</span>
                                     <span className="text-xl font-black text-blue-600">${Math.max(0, f.totalAmount - f.remainingAmount).toFixed(2)}</span>
                                  </div>
                                  <div className="bg-white p-5 rounded-3xl border-4 border-yellow-400 text-center shadow-xl">
                                     <span className="text-[10px] font-black text-yellow-600 block uppercase mb-1">Faltante</span>
                                     <span className="text-2xl font-black text-red-600">${Math.max(0, f.remainingAmount).toFixed(2)}</span>
                                  </div>
                               </div>

                               {f.items && f.items.length > 0 && (
                                 <div className="mt-8">
                                   <h4 className="text-xs font-black uppercase text-gray-400 tracking-widest mb-3 flex items-center gap-2">
                                     <Package size={14} /> Productos Financiados
                                   </h4>
                                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                     {f.items.map((item, idx) => (
                                       <div key={idx} className="bg-white px-4 py-2.5 rounded-xl border border-gray-200 flex justify-between items-center text-xs">
                                         <span className="font-bold text-gray-700 truncate pr-2">{item.quantity}x {item.name}</span>
                                         <span className="font-black text-gray-900 shrink-0">${(item.price * item.quantity).toFixed(2)}</span>
                                       </div>
                                     ))}
                                   </div>
                                 </div>
                               )}

                               <div className="mt-8">
                                  <h4 className="text-xs font-black uppercase text-gray-400 tracking-widest mb-4 flex items-center gap-2">
                                    <History size={14} /> Historial de Pagos
                                  </h4>
                                  <div className="space-y-3">
                                    {(f.payments || []).map((p, idx) => (
                                      <div key={p.id || idx} className="bg-white p-4 rounded-2xl border-2 border-gray-100 flex flex-wrap justify-between items-center gap-3">
                                        <div className="flex items-center gap-4 min-w-0">
                                           <div className="bg-green-100 p-2 rounded-xl text-green-600 shrink-0"><Check size={16} /></div>
                                           <div className="min-w-0">
                                             <div className="text-sm font-black text-gray-800 truncate">{p.note}</div>
                                             <div className="text-[10px] font-bold text-gray-400">
                                               {new Date(p.date).toLocaleString()} {p.method ? `• ${p.method.toUpperCase()}` : ''}
                                             </div>
                                           </div>
                                        </div>
                                        <div className="flex items-center gap-2 ml-auto">
                                          <div className="text-lg font-black text-green-600 mr-2">+ ${p.amount.toFixed(2)}</div>
                                          <button
                                            type="button"
                                            onClick={() => handlePrintFinancingReceipt(buildReceiptFromHistoryPayment(f, p))}
                                            className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors cursor-pointer"
                                            title="Imprimir Recibo"
                                          >
                                            <Printer size={15} />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDownloadFinancingReceiptPDF(buildReceiptFromHistoryPayment(f, p))}
                                            className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 transition-colors cursor-pointer"
                                            title="Descargar Recibo en PDF"
                                          >
                                            <FileText size={15} />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleSendFinancingReceiptWhatsApp(buildReceiptFromHistoryPayment(f, p))}
                                            className="p-2 rounded-xl bg-green-50 hover:bg-green-100 text-green-600 transition-colors cursor-pointer"
                                            title="Enviar Recibo por WhatsApp"
                                          >
                                            <MessageCircle size={15} />
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                    {(!f.payments || f.payments.length === 0) && <p className="text-center py-8 text-gray-400 font-bold italic">No hay pagos registrados aún.</p>}
                                  </div>
                               </div>
                            </div>
                          </div>

                          {/* Columna Derecha: Registrar Pago Individual */}
                          <div className="lg:col-span-1">
                            <div className="bg-yellow-50 rounded-[2.5rem] p-6 sm:p-8 border-4 border-yellow-400 shadow-2xl space-y-6 sticky top-4">
                               <div className="text-center">
                                 <div className="w-16 h-16 bg-yellow-400 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-lg">
                                   <DollarSign size={32} />
                                 </div>
                                 <h3 className="text-2xl font-black text-yellow-700 uppercase italic">Abono a Contrato</h3>
                                 <p className="text-xs font-bold text-yellow-600 uppercase tracking-widest">
                                   {isSettled ? 'Cuenta completada' : `Saldo actual: $${f.remainingAmount.toFixed(2)}`}
                                 </p>
                               </div>

                               {!isSettled ? (
                                 <>
                                   <div className="space-y-4">
                                      <div className="space-y-1">
                                        <label className="text-[10px] font-black uppercase text-yellow-800 tracking-widest">Monto del Pago</label>
                                        <div className="relative">
                                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-yellow-700">$</span>
                                          <input 
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={singleAbonoAmount}
                                            onChange={(e) => setSingleAbonoAmount(e.target.value)}
                                            placeholder="0.00"
                                            className="w-full bg-white border-2 border-yellow-200 rounded-2xl p-4 pl-10 text-2xl font-black text-yellow-700 outline-none focus:border-yellow-500 transition-all"
                                          />
                                        </div>
                                      </div>
                                      <div className="space-y-1">
                                        <label className="text-[10px] font-black uppercase text-yellow-800 tracking-widest">Observación (Opcional)</label>
                                        <input 
                                          type="text"
                                          value={singleAbonoNote}
                                          onChange={(e) => setSingleAbonoNote(e.target.value)}
                                          placeholder="Ej: Cuota 2"
                                          className="w-full bg-white border-2 border-yellow-200 rounded-2xl p-4 font-bold text-gray-700 outline-none focus:border-yellow-500 transition-all"
                                        />
                                      </div>
                                      <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase text-yellow-800 tracking-widest">Método de Pago</label>
                                        <div className="grid grid-cols-3 gap-2">
                                          {[
                                            { id: 'efectivo', icon: DollarSign, label: 'Efectivo' },
                                            { id: 'tarjeta', icon: CreditCard, label: 'Tarjeta' },
                                            { id: 'transferencia', icon: ArrowRightLeft, label: 'Transf.' },
                                          ].map((m) => (
                                            <button
                                              key={m.id}
                                              onClick={() => setAbonoMethod(m.id)}
                                              className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all cursor-pointer ${
                                               abonoMethod === m.id 
                                                 ? 'bg-yellow-100 border-yellow-500 text-yellow-700 shadow-inner' 
                                                 : 'bg-white border-yellow-100 text-yellow-500 hover:border-yellow-200'
                                              }`}
                                            >
                                              <m.icon size={16} />
                                              <span className="text-[8px] font-black uppercase mt-1">{m.label}</span>
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                   </div>

                                   <div className="space-y-3">
                                     <button 
                                       onClick={() => {
                                         const amount = roundMoney(parseFloat(singleAbonoAmount));
                                         if (isNaN(amount) || amount <= 0) {
                                           showMessage('Ingrese un monto válido', 'error');
                                           return;
                                         }
                                         if (amount > f.remainingAmount + 0.01) {
                                           showMessage('El monto excede el saldo restante', 'error');
                                           return;
                                         }
                                         const prevRem = roundMoney(Math.max(0, f.remainingAmount));
                                         const applied = roundMoney(Math.min(amount, prevRem));
                                         const nextRem = roundMoney(Math.max(0, prevRem - applied));
                                         const settledNow = nextRem <= 0.009;
                                         const nowIso = new Date().toISOString();
                                         const payId = Date.now();
                                         const noteText = singleAbonoNote.trim() || (settledNow ? 'Abono final - Cuenta saldada' : 'Abono de cuota');

                                         const newPayment: FinancingPayment = {
                                           id: payId,
                                           amount: applied,
                                           date: nowIso,
                                           note: noteText,
                                           method: abonoMethod
                                         };

                                         const nextStatus: 'activo' | 'completado' | 'atrasado' = settledNow ? 'completado' : f.status;
                                         const updatedFinancing: Financing = {
                                           ...f,
                                           remainingAmount: settledNow ? 0 : nextRem,
                                           status: nextStatus,
                                           payments: [...(f.payments || []), newPayment]
                                         };

                                         const nextFinancingsList = financingsList.map(item => item.id === f.id ? updatedFinancing : item);
                                         setFinancingsList(nextFinancingsList);
                                         cloudSync.saveFinancing(updatedFinancing);
                                         if (settledNow) {
                                           setSelectedDebtIds(prev => prev.filter(id => String(id) !== String(f.id)));
                                         }
                                         setSingleAbonoAmount('');
                                         setSingleAbonoNote('');

                                         const folderKey = getFinancingFolderKey(f);
                                         const customer = customersList.find(c =>
                                           String(c.id) === String(f.customerId) ||
                                           c.name.trim().toLowerCase() === (f.customerName || '').trim().toLowerCase()
                                         );
                                         const totalClientRemainingAfter = roundMoney(
                                           nextFinancingsList
                                             .filter(item => getFinancingFolderKey(item) === folderKey)
                                             .reduce((sum, item) => sum + Math.max(0, Number(item.remainingAmount) || 0), 0)
                                         );

                                         setLastFinancingReceipt({
                                           receiptId: `ABN-${payId.toString().slice(-6)}`,
                                           date: nowIso,
                                           customerId: customer?.id ?? f.customerId,
                                           customerName: customer?.name || f.customerName,
                                           customerPhone: customer?.phone || '',
                                           customerRnc: customer?.rnc || '',
                                           cashier: currentUser?.name || currentUser?.username || 'Cajero',
                                           paymentMethod: abonoMethod,
                                           note: noteText,
                                           isFullPayoff: settledNow,
                                           isGrouped: false,
                                           amountPaid: applied,
                                           previousSelectedDebt: prevRem,
                                           remainingSelectedDebt: settledNow ? 0 : nextRem,
                                           totalClientRemainingAfter,
                                           contracts: [{
                                             financingId: f.id,
                                             amountApplied: applied,
                                             previousRemaining: prevRem,
                                             newRemaining: settledNow ? 0 : nextRem,
                                             statusAfter: nextStatus
                                           }]
                                         });

                                         showMessage(settledNow ? '¡Contrato saldado con éxito!' : 'Pago registrado con éxito', 'success');
                                       }}
                                       className="w-full bg-yellow-600 hover:bg-yellow-700 text-white py-4 rounded-2xl font-black text-lg shadow-[0_6px_0_0_rgba(180,83,9,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-3 cursor-pointer"
                                     >
                                       <Plus size={22} /> REGISTRAR ABONO
                                     </button>

                                     <button
                                       onClick={() => {
                                         const payoff = roundMoney(f.remainingAmount);
                                         setConfirmDialog({
                                           text: `¿Confirmas saldar por completo el contrato #${f.id.toString().slice(-6)} de ${f.customerName} por $${payoff.toFixed(2)} (${abonoMethod.toUpperCase()})?`,
                                           onConfirm: () => {
                                             const nowIso = new Date().toISOString();
                                             const payId = Date.now();
                                             const noteText = singleAbonoNote.trim() || 'Saldo total de contrato';
                                             const newPayment: FinancingPayment = {
                                               id: payId,
                                               amount: payoff,
                                               date: nowIso,
                                               note: noteText,
                                               method: abonoMethod
                                             };
                                             const updatedFinancing: Financing = {
                                               ...f,
                                               remainingAmount: 0,
                                               status: 'completado',
                                               payments: [...(f.payments || []), newPayment]
                                             };
                                             const nextFinancingsList = financingsList.map(item => item.id === f.id ? updatedFinancing : item);
                                             setFinancingsList(nextFinancingsList);
                                             cloudSync.saveFinancing(updatedFinancing);
                                             setSelectedDebtIds(prev => prev.filter(id => String(id) !== String(f.id)));
                                             setSingleAbonoAmount('');
                                             setSingleAbonoNote('');

                                             const folderKey = getFinancingFolderKey(f);
                                             const customer = customersList.find(c =>
                                               String(c.id) === String(f.customerId) ||
                                               c.name.trim().toLowerCase() === (f.customerName || '').trim().toLowerCase()
                                             );
                                             const totalClientRemainingAfter = roundMoney(
                                               nextFinancingsList
                                                 .filter(item => getFinancingFolderKey(item) === folderKey)
                                                 .reduce((sum, item) => sum + Math.max(0, Number(item.remainingAmount) || 0), 0)
                                             );

                                             setLastFinancingReceipt({
                                               receiptId: `ABN-${payId.toString().slice(-6)}`,
                                               date: nowIso,
                                               customerId: customer?.id ?? f.customerId,
                                               customerName: customer?.name || f.customerName,
                                               customerPhone: customer?.phone || '',
                                               customerRnc: customer?.rnc || '',
                                               cashier: currentUser?.name || currentUser?.username || 'Cajero',
                                               paymentMethod: abonoMethod,
                                               note: noteText,
                                               isFullPayoff: true,
                                               isGrouped: false,
                                               amountPaid: payoff,
                                               previousSelectedDebt: payoff,
                                               remainingSelectedDebt: 0,
                                               totalClientRemainingAfter,
                                               contracts: [{
                                                 financingId: f.id,
                                                 amountApplied: payoff,
                                                 previousRemaining: payoff,
                                                 newRemaining: 0,
                                                 statusAfter: 'completado'
                                               }]
                                             });

                                             showMessage(`¡Contrato saldado por $${payoff.toFixed(2)}!`, 'success');
                                           }
                                         });
                                       }}
                                       className="w-full bg-green-600 hover:bg-green-700 text-white py-3.5 rounded-2xl font-black text-sm uppercase tracking-wider shadow-[0_4px_0_0_rgba(21,128,61,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
                                     >
                                       <CheckCircle2 size={18} /> SALDAR CUENTA (${f.remainingAmount.toFixed(2)})
                                     </button>
                                   </div>
                                 </>
                               ) : (
                                 <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-6 text-center space-y-2">
                                   <CheckCircle2 size={40} className="text-green-600 mx-auto" />
                                   <p className="font-black text-green-700 uppercase text-sm">Financiamiento Saldado</p>
                                   <p className="text-xs font-bold text-green-600">Este contrato ya fue pagado en su totalidad.</p>
                                 </div>
                               )}

                               <div className="text-center">
                                  <p className="text-[10px] font-bold text-yellow-600 italic">Cada abono o saldo queda registrado en el historial y en el corte de caja.</p>
                               </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : selectedFolderKey ? (
                  (() => {
                    const folder = clientFinancingFolders.find(fl => fl.folderKey === selectedFolderKey);
                    if (!folder) {
                      return (
                        <div className="flex-1 flex flex-col items-center justify-center py-20 gap-4">
                          <Folder size={64} className="text-gray-300" />
                          <p className="font-black text-gray-500 uppercase">Carpeta no encontrada</p>
                          <button
                            onClick={() => setSelectedFolderKey(null)}
                            className="bg-yellow-500 text-white px-5 py-2.5 rounded-xl font-black text-xs uppercase cursor-pointer"
                          >
                            Volver a Carpetas
                          </button>
                        </div>
                      );
                    }

                    const selectedTargets = folder.pendingFinancings.filter(f =>
                      selectedDebtIds.some(id => String(id) === String(f.id))
                    );
                    const totalGroupedDebt = roundMoney(selectedTargets.reduce((sum, f) => sum + Math.max(0, Number(f.remainingAmount) || 0), 0));
                    const allClientPayments = folder.financings
                      .flatMap(f => (f.payments || []).map(p => ({ ...p, financingId: f.id })))
                      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

                    return (
                      <div className="flex-1 flex flex-col min-h-0">
                        {/* Encabezado de Carpeta del Cliente */}
                        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              onClick={() => {
                                setSelectedFolderKey(null);
                                setSelectedDebtIds([]);
                                setGroupedAbonoAmount('');
                                setGroupedAbonoNote('');
                              }}
                              className="flex items-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-red-800 px-4 py-2 rounded-xl font-black text-xs uppercase tracking-wider hover:translate-x-[-4px] transition-transform shadow-md cursor-pointer"
                            >
                              <ArrowLeft size={16} /> Volver a Carpetas
                            </button>
                            <div className="flex items-center gap-3 bg-amber-50 border-2 border-amber-300 px-4 py-2 rounded-2xl">
                              <FolderOpen size={22} className="text-amber-600 shrink-0" />
                              <div>
                                <div className="text-sm sm:text-base font-black text-gray-800 uppercase italic leading-tight">
                                  Carpeta: {folder.customerName}
                                </div>
                                <div className="text-[10px] font-bold text-amber-700 uppercase">
                                  {folder.financings.length} financiamiento(s) • {folder.pendingFinancings.length} pendiente(s)
                                  {folder.customer?.phone ? ` • Tel: ${folder.customer.phone}` : ''}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {folder.pendingFinancings.length > 0 && (
                              <button
                                onClick={() => setSelectedDebtIds(folder.pendingFinancings.map(f => f.id))}
                                className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-md transition-all cursor-pointer active:scale-95"
                              >
                                <Layers size={16} />
                                Agrupar Todas las Deudas (${folder.totalRemaining.toFixed(2)})
                              </button>
                            )}
                            {folder.totalRemaining > 0.009 && (
                              <button
                                onClick={() => {
                                  if (!folder.customer?.phone) {
                                    showMessage('El cliente no tiene teléfono registrado', 'error');
                                    return;
                                  }
                                  const message = `Hola ${folder.customerName}, le saludamos de Y.G Facturación. Le enviamos el resumen de su carpeta de financiamientos:\n\n*Cuentas Pendientes:* ${folder.pendingFinancings.length}\n*Saldo Agrupado Total:* $${folder.totalRemaining.toFixed(2)}\n\nPuede pasar por caja para abonar o saldar sus cuentas. ¡Gracias!`;
                                  const phone = folder.customer.phone.replace(/\D/g, '');
                                  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
                                }}
                                className="bg-green-500 hover:bg-green-600 text-white px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-md transition-all cursor-pointer active:scale-95"
                              >
                                <MessageCircle size={16} /> WhatsApp Carpeta
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Resumen Financiero de la Carpeta */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                          <div className="bg-gray-50 border-2 border-gray-100 rounded-2xl p-4">
                            <span className="text-[10px] font-black uppercase text-gray-400 block">Total Financiado</span>
                            <span className="text-xl font-black text-gray-800">${folder.totalFinanced.toFixed(2)}</span>
                          </div>
                          <div className="bg-blue-50 border-2 border-blue-100 rounded-2xl p-4">
                            <span className="text-[10px] font-black uppercase text-blue-500 block">Total Abonado</span>
                            <span className="text-xl font-black text-blue-700">${folder.totalPaid.toFixed(2)}</span>
                          </div>
                          <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4">
                            <span className="text-[10px] font-black uppercase text-red-500 block">Deuda Total Pendiente</span>
                            <span className="text-2xl font-black text-red-600">${folder.totalRemaining.toFixed(2)}</span>
                          </div>
                          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4">
                            <span className="text-[10px] font-black uppercase text-amber-700 block">Agrupado Seleccionado</span>
                            <span className="text-2xl font-black text-amber-700">
                              {selectedTargets.length} • ${totalGroupedDebt.toFixed(2)}
                            </span>
                          </div>
                        </div>

                        {/* Contenido de la Carpeta: Lista de Deudas + Panel Pago Agrupado */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0 overflow-y-auto custom-scrollbar pb-4">
                          {/* Columna Izquierda: Todos los financiamientos del cliente + Historial consolidado */}
                          <div className="lg:col-span-2 space-y-6">
                            <div className="bg-gray-50 rounded-3xl border-2 border-gray-100 p-5">
                              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                <div>
                                  <h3 className="font-black text-gray-800 uppercase text-sm tracking-tight">
                                    Todos los Financiamientos del Cliente ({folder.financings.length})
                                  </h3>
                                  <p className="text-[11px] font-bold text-gray-400">
                                    Marca las deudas pendientes que deseas agrupar para abonar o saldar juntas.
                                  </p>
                                </div>
                                {folder.pendingFinancings.length > 0 && (
                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={() => setSelectedDebtIds(folder.pendingFinancings.map(f => f.id))}
                                      className="bg-amber-100 hover:bg-amber-200 text-amber-800 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-colors cursor-pointer"
                                    >
                                      Seleccionar Todas ({folder.pendingFinancings.length})
                                    </button>
                                    {selectedTargets.length > 0 && (
                                      <button
                                        onClick={() => setSelectedDebtIds([])}
                                        className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-colors cursor-pointer"
                                      >
                                        Limpiar
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>

                              <div className="space-y-3">
                                {folder.financings.map(f => {
                                  const isPending = roundMoney(f.remainingAmount) > 0.009 && f.status !== 'completado';
                                  const isSelected = selectedDebtIds.some(id => String(id) === String(f.id));
                                  const itemsPreview = (f.items || []).slice(0, 3).map(it => `${it.quantity}x ${it.name}`).join(', ');
                                  const extraItemsCount = Math.max(0, (f.items || []).length - 3);

                                  return (
                                    <div
                                      key={f.id}
                                      className={`bg-white p-5 rounded-2xl border-2 transition-all shadow-sm ${
                                        isSelected && isPending
                                          ? 'border-amber-400 ring-2 ring-amber-100'
                                          : 'border-gray-100 hover:border-yellow-300'
                                      }`}
                                    >
                                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="flex items-start gap-3.5 flex-1 min-w-0">
                                          {isPending ? (
                                            <button
                                              type="button"
                                              onClick={() => toggleDebtSelection(f.id)}
                                              className={`mt-1 p-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
                                                isSelected ? 'text-amber-600 bg-amber-50' : 'text-gray-300 hover:text-amber-500'
                                              }`}
                                              title={isSelected ? 'Quitar del grupo' : 'Agrupar esta deuda'}
                                            >
                                              {isSelected ? <CheckSquare size={24} /> : <Square size={24} />}
                                            </button>
                                          ) : (
                                            <div className="mt-1 p-1 text-green-500 shrink-0" title="Completado">
                                              <CheckCircle2 size={24} />
                                            </div>
                                          )}

                                          <div className="flex-1 min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                              <span className="font-black text-gray-800 text-base uppercase">
                                                Contrato #{f.id.toString().slice(-6)}
                                              </span>
                                              <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase ${
                                                f.status === 'activo' ? 'bg-blue-100 text-blue-700' :
                                                f.status === 'completado' ? 'bg-green-100 text-green-700' :
                                                'bg-red-100 text-red-700'
                                              }`}>
                                                {f.status}
                                              </span>
                                              {isSelected && isPending && (
                                                <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-300">
                                                  En Grupo
                                                </span>
                                              )}
                                            </div>
                                            <div className="text-[11px] font-bold text-gray-400 mt-1">
                                              Fecha: {new Date(f.startDate).toLocaleDateString()} • {f.installmentsCount} cuotas ({f.installmentsFrequency})
                                            </div>
                                            {itemsPreview && (
                                              <div className="text-xs font-semibold text-gray-600 mt-1.5 truncate">
                                                {itemsPreview}{extraItemsCount > 0 ? ` (+${extraItemsCount} más)` : ''}
                                              </div>
                                            )}
                                            <div className="flex flex-wrap items-center gap-4 mt-2.5 text-xs">
                                              <span className="font-bold text-gray-500">
                                                Total: <strong className="text-gray-800">${f.totalAmount.toFixed(2)}</strong>
                                              </span>
                                              <span className="font-bold text-gray-500">
                                                Abonado: <strong className="text-blue-600">${Math.max(0, f.totalAmount - f.remainingAmount).toFixed(2)}</strong>
                                              </span>
                                              <span className="font-bold text-gray-500">
                                                Restante: <strong className={isPending ? 'text-red-600 text-sm' : 'text-green-600'}>${Math.max(0, f.remainingAmount).toFixed(2)}</strong>
                                              </span>
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                                          <button
                                            onClick={() => setViewingHistoryId(f.id)}
                                            className="bg-gray-100 hover:bg-yellow-100 text-gray-600 hover:text-yellow-700 px-3 py-2 rounded-xl text-[10px] font-black uppercase flex items-center gap-1.5 transition-colors cursor-pointer"
                                          >
                                            <History size={14} /> Historial
                                          </button>
                                          <button
                                            onClick={() => setSelectedFinancingId(f.id)}
                                            className="bg-yellow-100 hover:bg-yellow-200 text-yellow-800 px-3 py-2 rounded-xl text-[10px] font-black uppercase flex items-center gap-1.5 transition-colors cursor-pointer"
                                          >
                                            Ver / Abono Individual <ArrowRight size={14} />
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Historial Consolidado del Cliente */}
                            <div className="bg-gray-50 rounded-3xl border-2 border-gray-100 p-5">
                              <h4 className="text-xs font-black uppercase text-gray-500 tracking-widest mb-4 flex items-center gap-2">
                                <History size={15} /> Historial Consolidado de Pagos ({allClientPayments.length})
                              </h4>
                              {allClientPayments.length > 0 ? (
                                <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1 custom-scrollbar">
                                  {allClientPayments.map((p, idx) => {
                                    const parentF = folder.financings.find(x => String(x.id) === String(p.financingId));
                                    return (
                                      <div key={`${p.financingId}-${p.id || idx}`} className="bg-white p-3.5 rounded-2xl border border-gray-200 flex flex-wrap justify-between items-center gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                          <div className="bg-green-100 p-2 rounded-xl text-green-600 shrink-0"><Check size={15} /></div>
                                          <div className="min-w-0">
                                            <div className="text-xs font-black text-gray-800 truncate">{p.note}</div>
                                            <div className="text-[10px] font-bold text-gray-400">
                                              Contrato #{String(p.financingId).slice(-6)} • {new Date(p.date).toLocaleString()} {p.method ? `• ${p.method.toUpperCase()}` : ''}
                                            </div>
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-1.5 ml-auto shrink-0">
                                          <div className="text-sm font-black text-green-600 mr-1.5">+ ${p.amount.toFixed(2)}</div>
                                          {parentF && (
                                            <>
                                              <button
                                                type="button"
                                                onClick={() => handlePrintFinancingReceipt(buildReceiptFromHistoryPayment(parentF, p))}
                                                className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors cursor-pointer"
                                                title="Imprimir Recibo"
                                              >
                                                <Printer size={14} />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleDownloadFinancingReceiptPDF(buildReceiptFromHistoryPayment(parentF, p))}
                                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors cursor-pointer"
                                                title="Descargar PDF"
                                              >
                                                <FileText size={14} />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleSendFinancingReceiptWhatsApp(buildReceiptFromHistoryPayment(parentF, p))}
                                                className="p-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-600 transition-colors cursor-pointer"
                                                title="Enviar por WhatsApp"
                                              >
                                                <MessageCircle size={14} />
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="text-center py-6 text-xs font-bold text-gray-400 italic">No se han registrado abonos para este cliente aún.</p>
                              )}
                            </div>
                          </div>

                          {/* Columna Derecha: Panel de Pago Agrupado y Saldo Total */}
                          <div className="lg:col-span-1">
                            <div className="bg-yellow-50 rounded-[2.5rem] p-6 sm:p-7 border-4 border-yellow-400 shadow-2xl space-y-5 sticky top-2">
                              <div className="text-center">
                                <div className="w-14 h-14 bg-amber-500 rounded-2xl flex items-center justify-center text-white mx-auto mb-3 shadow-lg">
                                  <Layers size={28} />
                                </div>
                                <h3 className="text-xl sm:text-2xl font-black text-yellow-800 uppercase italic tracking-tight">
                                  Deuda Agrupada
                                </h3>
                                <p className="text-[11px] font-bold text-yellow-700 uppercase tracking-wider mt-0.5">
                                  {folder.pendingFinancings.length === 0
                                    ? 'Todas las cuentas saldadas'
                                    : `${selectedTargets.length} de ${folder.pendingFinancings.length} deuda(s) agrupadas`}
                                </p>
                              </div>

                              {folder.pendingFinancings.length > 0 ? (
                                <>
                                  <div className="bg-white rounded-2xl p-4 border-2 border-yellow-200 text-center">
                                    <span className="text-[10px] font-black uppercase text-gray-400 block">Total a Pagar (Grupo)</span>
                                    <span className="text-3xl font-black text-red-600">${totalGroupedDebt.toFixed(2)}</span>
                                    {selectedTargets.length < folder.pendingFinancings.length && (
                                      <button
                                        onClick={() => setSelectedDebtIds(folder.pendingFinancings.map(f => f.id))}
                                        className="mt-2 text-[10px] font-black uppercase text-amber-700 hover:text-amber-900 underline block mx-auto cursor-pointer"
                                      >
                                        Incluir todas las pendientes (${folder.totalRemaining.toFixed(2)})
                                      </button>
                                    )}
                                  </div>

                                  {selectedTargets.length > 0 && (
                                    <div className="bg-white/80 rounded-2xl p-3 border border-yellow-200 space-y-1.5 max-h-[130px] overflow-y-auto custom-scrollbar">
                                      <span className="text-[9px] font-black uppercase text-yellow-800 tracking-widest block">
                                        Orden de aplicación (más antigua primero):
                                      </span>
                                      {selectedTargets.map(t => (
                                        <div key={t.id} className="flex justify-between items-center text-[11px] font-bold text-gray-700">
                                          <span>Contrato #{t.id.toString().slice(-6)}</span>
                                          <span className="font-black text-red-600">${t.remainingAmount.toFixed(2)}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  <div className="space-y-3">
                                    <div className="space-y-1">
                                      <div className="flex justify-between items-center">
                                        <label className="text-[10px] font-black uppercase text-yellow-800 tracking-widest">Monto a Abonar</label>
                                        {totalGroupedDebt > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => setGroupedAbonoAmount(totalGroupedDebt.toFixed(2))}
                                            className="text-[10px] font-black uppercase text-amber-700 hover:text-amber-900 underline cursor-pointer"
                                          >
                                            Llenar Total (${totalGroupedDebt.toFixed(2)})
                                          </button>
                                        )}
                                      </div>
                                      <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-yellow-700">$</span>
                                        <input
                                          type="number"
                                          step="0.01"
                                          min="0"
                                          value={groupedAbonoAmount}
                                          onChange={(e) => setGroupedAbonoAmount(e.target.value)}
                                          placeholder="0.00"
                                          className="w-full bg-white border-2 border-yellow-200 rounded-2xl p-3.5 pl-10 text-2xl font-black text-yellow-800 outline-none focus:border-yellow-500 transition-all"
                                        />
                                      </div>
                                    </div>

                                    <div className="space-y-1">
                                      <label className="text-[10px] font-black uppercase text-yellow-800 tracking-widest">Nota (Opcional)</label>
                                      <input
                                        type="text"
                                        value={groupedAbonoNote}
                                        onChange={(e) => setGroupedAbonoNote(e.target.value)}
                                        placeholder="Ej: Abono a cuenta agrupada"
                                        className="w-full bg-white border-2 border-yellow-200 rounded-2xl p-3 font-bold text-sm text-gray-700 outline-none focus:border-yellow-500 transition-all"
                                      />
                                    </div>

                                    <div className="space-y-1.5">
                                      <label className="text-[10px] font-black uppercase text-yellow-800 tracking-widest">Método de Pago</label>
                                      <div className="grid grid-cols-3 gap-2">
                                        {[
                                          { id: 'efectivo', icon: DollarSign, label: 'Efectivo' },
                                          { id: 'tarjeta', icon: CreditCard, label: 'Tarjeta' },
                                          { id: 'transferencia', icon: ArrowRightLeft, label: 'Transf.' },
                                        ].map((m) => (
                                          <button
                                            key={m.id}
                                            type="button"
                                            onClick={() => setAbonoMethod(m.id)}
                                            className={`flex flex-col items-center justify-center p-2.5 rounded-xl border-2 transition-all cursor-pointer ${
                                              abonoMethod === m.id
                                                ? 'bg-yellow-100 border-yellow-500 text-yellow-800 shadow-inner'
                                                : 'bg-white border-yellow-100 text-yellow-500 hover:border-yellow-200'
                                            }`}
                                          >
                                            <m.icon size={16} />
                                            <span className="text-[8px] font-black uppercase mt-1">{m.label}</span>
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="space-y-3 pt-1">
                                    <button
                                      type="button"
                                      disabled={selectedTargets.length === 0}
                                      onClick={() => handleGroupedAbono(folder)}
                                      className="w-full bg-yellow-600 hover:bg-yellow-700 disabled:opacity-40 disabled:cursor-not-allowed text-white py-4 rounded-2xl font-black text-base uppercase tracking-wider shadow-[0_6px_0_0_rgba(180,83,9,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                      <Plus size={20} /> Abonar a Deuda Agrupada
                                    </button>

                                    <button
                                      type="button"
                                      disabled={selectedTargets.length === 0 || totalGroupedDebt <= 0.009}
                                      onClick={() => handleSettleGroupedDebts(folder)}
                                      className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed text-white py-3.5 rounded-2xl font-black text-sm uppercase tracking-wider shadow-[0_4px_0_0_rgba(21,128,61,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                      <CheckCircle2 size={18} /> Saldar Seleccionadas (${totalGroupedDebt.toFixed(2)})
                                    </button>
                                  </div>
                                </>
                              ) : (
                                <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-6 text-center space-y-2">
                                  <CheckCircle2 size={44} className="text-green-600 mx-auto" />
                                  <p className="font-black text-green-700 uppercase text-sm">¡Cliente al Día!</p>
                                  <p className="text-xs font-bold text-green-600">
                                    Todos los financiamientos de {folder.customerName} han sido saldados.
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="flex-1 flex flex-col min-h-0">
                    <div className="flex flex-col lg:flex-row gap-8 flex-1 min-h-0">
                      {/* Lado Izquierdo: Carpetas de Clientes / Listado de Contratos */}
                      <div className="flex-1 flex flex-col min-h-0">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
                          <div className="bg-blue-50 p-5 rounded-3xl border-2 border-blue-100 flex items-center gap-4">
                              <div className="p-3.5 bg-blue-100 rounded-2xl text-blue-600"><ClipboardList size={28} /></div>
                              <div>
                                <span className="text-[10px] font-black uppercase text-blue-400">Contratos Activos</span>
                                <div className="text-2xl sm:text-3xl font-black text-blue-700">{financingsList.filter(f => f.status === 'activo').length}</div>
                              </div>
                          </div>
                          <div className="bg-red-50 p-5 rounded-3xl border-2 border-red-100 flex items-center gap-4">
                              <div className="p-3.5 bg-red-100 rounded-2xl text-red-600"><AlertTriangle size={28} /></div>
                              <div>
                                <span className="text-[10px] font-black uppercase text-red-400">En Atraso</span>
                                <div className="text-2xl sm:text-3xl font-black text-red-700">{financingsList.filter(f => f.status === 'atrasado').length}</div>
                              </div>
                          </div>
                          <div className="bg-green-50 p-5 rounded-3xl border-2 border-green-100 flex items-center gap-4">
                              <div className="p-3.5 bg-green-100 rounded-2xl text-green-600"><CheckCircle2 size={28} /></div>
                              <div>
                                <span className="text-[10px] font-black uppercase text-green-400">Completados</span>
                                <div className="text-2xl sm:text-3xl font-black text-green-700">{financingsList.filter(f => f.status === 'completado').length}</div>
                              </div>
                          </div>
                        </div>

                        <div className="flex-1 bg-gray-50 rounded-3xl border-2 border-gray-100 overflow-hidden flex flex-col min-h-0">
                          <div className="bg-white p-4 border-b-2 border-gray-100 flex flex-col gap-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex bg-amber-50 p-1 rounded-xl border border-amber-200 gap-1">
                                <button
                                  onClick={() => setFinancingViewMode('folders')}
                                  className={`px-4 py-2 rounded-lg text-xs font-black uppercase flex items-center gap-2 transition-all cursor-pointer ${
                                    financingViewMode === 'folders'
                                      ? 'bg-amber-500 text-white shadow-sm'
                                      : 'text-amber-700 hover:bg-amber-100'
                                  }`}
                                >
                                  <FolderOpen size={15} /> Carpetas por Cliente ({clientFinancingFolders.length})
                                </button>
                                <button
                                  onClick={() => setFinancingViewMode('contracts')}
                                  className={`px-4 py-2 rounded-lg text-xs font-black uppercase flex items-center gap-2 transition-all cursor-pointer ${
                                    financingViewMode === 'contracts'
                                      ? 'bg-amber-500 text-white shadow-sm'
                                      : 'text-amber-700 hover:bg-amber-100'
                                  }`}
                                >
                                  <Layers size={15} /> Todos los Contratos ({financingsList.length})
                                </button>
                              </div>

                              <div className="flex bg-gray-100 p-1 rounded-xl gap-1 overflow-x-auto">
                                {(['todos', 'activo', 'atrasado', 'completado'] as const).map((status) => (
                                  <button
                                    key={status}
                                    onClick={() => setFinancingStatusFilter(status)}
                                    className={`px-3.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tighter transition-all whitespace-nowrap cursor-pointer ${
                                      financingStatusFilter === status 
                                        ? 'bg-white text-yellow-600 shadow-sm' 
                                        : 'text-gray-400 hover:text-gray-600'
                                    }`}
                                  >
                                    {status}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="w-full sm:w-2/3">
                              <CustomerSearchSelect 
                                customers={customersList}
                                value={financingCustomerFilter}
                                onChange={setFinancingCustomerFilter}
                                placeholder="Buscar o filtrar carpeta de cliente..."
                                colorScheme="yellow"
                                className="w-full"
                              />
                            </div>
                          </div>

                          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                            {financingViewMode === 'folders' ? (
                              (() => {
                                const filteredFolders = clientFinancingFolders.filter(folder => {
                                  const matchesCustomer = financingCustomerFilter === null ||
                                    (folder.customerId !== null && String(folder.customerId) === String(financingCustomerFilter));
                                  const matchesStatus = financingStatusFilter === 'todos' ||
                                    folder.folderStatus === financingStatusFilter ||
                                    folder.financings.some(f => f.status === financingStatusFilter);
                                  return matchesCustomer && matchesStatus;
                                });

                                return filteredFolders.length > 0 ? (
                                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                                    {filteredFolders.map(folder => (
                                      <div
                                        key={folder.folderKey}
                                        className="relative pt-2"
                                      >
                                        {/* Pestaña visual de carpeta */}
                                        <div className={`ml-5 w-28 h-2.5 rounded-t-xl ${
                                          folder.folderStatus === 'atrasado' ? 'bg-red-400' :
                                          folder.folderStatus === 'activo' ? 'bg-amber-400' :
                                          'bg-green-400'
                                        }`} />
                                        <div
                                          onClick={() => openClientFolder(folder.folderKey)}
                                          className="bg-white p-5 rounded-2xl border-2 border-gray-200 hover:border-amber-400 transition-all shadow-sm hover:shadow-md cursor-pointer flex flex-col justify-between gap-4"
                                        >
                                          <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-3.5 min-w-0">
                                              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm ${
                                                folder.folderStatus === 'atrasado' ? 'bg-red-500' :
                                                folder.folderStatus === 'activo' ? 'bg-amber-500' :
                                                'bg-green-500'
                                              }`}>
                                                <Folder size={24} />
                                              </div>
                                              <div className="min-w-0">
                                                <h4 className="text-lg font-black text-gray-800 uppercase italic tracking-tight truncate">
                                                  {folder.customerName}
                                                </h4>
                                                <div className="text-[11px] font-bold text-gray-400 flex flex-wrap items-center gap-2">
                                                  <span>{folder.financings.length} financiamiento(s)</span>
                                                  {folder.customer?.phone && <span>• {folder.customer.phone}</span>}
                                                </div>
                                              </div>
                                            </div>
                                            <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase shrink-0 ${
                                              folder.folderStatus === 'atrasado' ? 'bg-red-100 text-red-700' :
                                              folder.folderStatus === 'activo' ? 'bg-amber-100 text-amber-800' :
                                              'bg-green-100 text-green-700'
                                            }`}>
                                              {folder.folderStatus === 'completado' ? 'Saldado' : `${folder.pendingFinancings.length} Pend.`}
                                            </span>
                                          </div>

                                          <div className="grid grid-cols-3 gap-2 bg-gray-50 rounded-xl p-3 border border-gray-100 text-center">
                                            <div>
                                              <span className="text-[9px] font-black uppercase text-gray-400 block">Financiado</span>
                                              <span className="text-xs font-black text-gray-700">${folder.totalFinanced.toFixed(2)}</span>
                                            </div>
                                            <div>
                                              <span className="text-[9px] font-black uppercase text-blue-400 block">Abonado</span>
                                              <span className="text-xs font-black text-blue-600">${folder.totalPaid.toFixed(2)}</span>
                                            </div>
                                            <div>
                                              <span className="text-[9px] font-black uppercase text-red-400 block">Por Cobrar</span>
                                              <span className={`text-sm font-black ${folder.totalRemaining > 0.009 ? 'text-red-600' : 'text-green-600'}`}>
                                                ${folder.totalRemaining.toFixed(2)}
                                              </span>
                                            </div>
                                          </div>

                                          <div className="flex items-center justify-between gap-2 pt-1">
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                openClientFolder(folder.folderKey);
                                              }}
                                              className="flex-1 bg-amber-500 hover:bg-amber-600 text-white py-2.5 px-3 rounded-xl font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                            >
                                              <FolderOpen size={15} />
                                              {folder.pendingFinancings.length > 1 ? 'Abrir Carpeta / Agrupar' : 'Abrir Carpeta'}
                                            </button>
                                            {folder.totalRemaining > 0.009 && folder.customer?.phone && (
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  const message = `Hola ${folder.customerName}, le saludamos de Y.G Facturación. Tiene ${folder.pendingFinancings.length} financiamiento(s) pendiente(s) por un saldo total de *$${folder.totalRemaining.toFixed(2)}*. Favor pasar por caja. ¡Gracias!`;
                                                  const phone = folder.customer!.phone.replace(/\D/g, '');
                                                  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
                                                }}
                                                className="bg-green-500 hover:bg-green-600 text-white p-2.5 rounded-xl transition-colors cursor-pointer"
                                                title="Enviar recordatorio agrupado por WhatsApp"
                                              >
                                                <MessageCircle size={16} />
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="py-20 text-center opacity-25">
                                    <Folder size={72} className="mx-auto mb-4" />
                                    <p className="text-xl font-black uppercase whitespace-pre-line">
                                      {financingStatusFilter === 'todos'
                                        ? 'No hay carpetas de clientes registradas'
                                        : `No hay carpetas con estado\n"${financingStatusFilter.toUpperCase()}"`}
                                    </p>
                                  </div>
                                );
                              })()
                            ) : (
                              <div className="grid grid-cols-1 gap-4">
                                {financingsList.filter(f => 
                                  (financingStatusFilter === 'todos' || f.status === financingStatusFilter) &&
                                  (financingCustomerFilter === null || String(f.customerId) === String(financingCustomerFilter))
                                ).length > 0 ? (
                                  financingsList
                                    .filter(f => 
                                      (financingStatusFilter === 'todos' || f.status === financingStatusFilter) &&
                                      (financingCustomerFilter === null || String(f.customerId) === String(financingCustomerFilter))
                                    )
                                    .map(f => (
                                      <div 
                                        key={f.id}
                                        className="bg-white p-5 rounded-2xl border-2 border-gray-100 hover:border-yellow-400 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group shadow-sm"
                                      >
                                        <div className="flex items-center gap-4">
                                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-xl shrink-0 ${
                                            f.status === 'activo' ? 'bg-blue-500' : f.status === 'completado' ? 'bg-green-500' : 'bg-red-500'
                                          }`}>
                                            {f.customerName.charAt(0)}
                                          </div>
                                          <div className="text-left">
                                            <h4 className="text-lg font-black text-gray-800 uppercase italic tracking-tighter">{f.customerName}</h4>
                                            <div className="flex flex-wrap items-center gap-3 mt-1 text-xs">
                                              <span className="font-bold text-gray-400">#{f.id.toString().slice(-6)}</span>
                                              <span className="font-bold text-gray-400">Monto: <span className="text-gray-600">${f.totalAmount.toFixed(2)}</span></span>
                                              <span className="font-bold text-gray-400">Restante: <span className="text-red-500 font-black">${f.remainingAmount.toFixed(2)}</span></span>
                                            </div>
                                          </div>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-end gap-2">
                                          <button
                                            onClick={() => openClientFolder(getFinancingFolderKey(f))}
                                            className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-3 py-2 rounded-xl text-[10px] font-black uppercase flex items-center gap-1.5 transition-all cursor-pointer"
                                          >
                                            <FolderOpen size={14} /> Carpeta
                                          </button>
                                          <button 
                                            onClick={() => setViewingHistoryId(f.id)}
                                            className="bg-gray-100 hover:bg-yellow-100 text-gray-500 hover:text-yellow-600 px-3 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                                            title="Ver Historial de Pagos"
                                          >
                                            <History size={14} />
                                            <span className="text-[10px] font-black uppercase">Historial</span>
                                          </button>
                                          <span className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase ${
                                            f.status === 'activo' ? 'bg-blue-100 text-blue-600' : f.status === 'completado' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                                          }`}>
                                            {f.status}
                                          </span>
                                          <button 
                                            onClick={() => setSelectedFinancingId(f.id)}
                                            className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-2 rounded-xl text-[10px] font-black uppercase flex items-center gap-1 transition-colors cursor-pointer"
                                          >
                                            Detalles <ArrowRight size={14} />
                                          </button>
                                        </div>
                                      </div>
                                    ))
                                ) : (
                                  <div className="py-20 text-center opacity-20">
                                    <CreditCard size={80} className="mx-auto mb-4" />
                                    <p className="text-2xl font-black uppercase whitespace-pre-line">
                                      {financingStatusFilter === 'todos' 
                                        ? 'No hay financiamientos registrados' 
                                        : `No hay cuentas con estado\n"${financingStatusFilter.toUpperCase()}"`}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Lado Derecho: Recordatorios Automáticos */}
                      <div className="w-full lg:w-[360px] flex flex-col gap-6">
                        <div className="bg-yellow-50 rounded-3xl border-4 border-yellow-400 p-6 shadow-xl flex-1 flex flex-col overflow-hidden">
                           <div className="flex items-center gap-3 mb-6">
                              <div className="p-3 bg-yellow-400 rounded-2xl text-white shadow-lg">
                                <Bell size={24} />
                              </div>
                              <div>
                                <h3 className="font-black text-yellow-800 text-lg uppercase italic tracking-tighter">Recordatorios</h3>
                                <p className="text-[10px] font-bold text-yellow-600 uppercase tracking-widest">Sugeridos para hoy</p>
                              </div>
                           </div>

                           <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                              {pendingReminders.length > 0 ? (
                                pendingReminders.map(f => (
                                  <div key={f.id} className="bg-white rounded-2xl p-4 border-2 border-yellow-200 shadow-sm hover:border-yellow-500 transition-all space-y-3">
                                    <div className="flex items-center gap-3">
                                      <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center text-yellow-700 font-black">
                                        {f.customerName.charAt(0)}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <h4 className="font-black text-gray-800 uppercase text-xs truncate italic">{f.customerName}</h4>
                                        <p className="text-[10px] font-bold text-red-500">Saldo: ${f.remainingAmount.toFixed(2)}</p>
                                      </div>
                                    </div>
                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => openClientFolder(getFinancingFolderKey(f))}
                                        className="flex-1 bg-amber-100 hover:bg-amber-200 text-amber-800 py-2 rounded-xl font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer"
                                      >
                                        <FolderOpen size={13} /> Carpeta
                                      </button>
                                      <button 
                                        onClick={() => {
                                          const customer = customersList.find(c => String(c.id) === String(f.customerId));
                                          if (!customer?.phone) {
                                            showMessage('El cliente no tiene teléfono', 'error');
                                            return;
                                          }
                                          const installmentAmount = f.installmentsCount > 0 ? (f.totalAmount - f.downPayment) / f.installmentsCount : f.remainingAmount;
                                          const message = `Hola ${f.customerName}, le saludamos de Y.G Facturación. Le recordamos que tiene un pago pendiente por su financiamiento.\n\n*Saldo:* $${f.remainingAmount.toFixed(2)}\n*Cuota:* $${installmentAmount.toFixed(2)}\n\nFavor pasar por caja. ¡Gracias!`;
                                          const phone = customer.phone.replace(/\D/g, '');
                                          window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
                                        }}
                                        className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-xl font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 transition-all shadow-md active:scale-95 cursor-pointer"
                                      >
                                        <MessageCircle size={13} /> WhatsApp
                                      </button>
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <div className="py-12 text-center text-gray-400 font-bold opacity-50 flex flex-col items-center gap-3">
                                   <CheckCircle size={48} />
                                   <p className="text-xs uppercase tracking-widest">Al día. No hay recordatorios pendientes.</p>
                                </div>
                              )}
                           </div>
                           
                           {pendingReminders.length > 0 && (
                             <div className="mt-6 pt-4 border-t-2 border-yellow-200">
                                <p className="text-[9px] font-bold text-yellow-700 text-center uppercase tracking-widest leading-tight">
                                  La "Inteligencia de Cobro" detecta clientes que no han abonado en su frecuencia pactada.
                                </p>
                             </div>
                           )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ) : currentView === 'salidas' ? (
            <motion.div
              key="salidas-view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full bg-white rounded-[2.5rem] shadow-2xl border-4 border-red-500 overflow-hidden min-h-[500px] sm:min-h-[700px] flex flex-col"
            >
              <div className="bg-gradient-to-r from-red-600 to-red-800 p-8 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setCurrentView('ventas')}
                    className="bg-white/20 hover:bg-white/30 text-white px-3.5 py-2 rounded-xl text-xs uppercase font-black transition-all border border-white/30 hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                    title="Volver a Ventas"
                  >
                    <ArrowLeft size={16} />
                    <span>Volver a Ventas</span>
                  </button>
                  <div>
                    <h2 className="text-3xl sm:text-4xl font-black uppercase italic tracking-tighter flex items-center gap-3">
                      <ArrowUpCircle size={36} /> Salidas de Dinero
                    </h2>
                    <p className="font-bold opacity-80 uppercase tracking-widest text-xs sm:text-sm">Registro de gastos y pagos externos</p>
                  </div>
                </div>
                <div className="bg-white/20 p-4 rounded-3xl backdrop-blur-sm border border-white/30 text-right shrink-0">
                  <p className="text-[10px] font-black uppercase mb-1">Total Salidas Hoy</p>
                  <p className="text-3xl font-black">
                    ${cashOutsList
                      .filter(c => c.date.startsWith(new Date().toISOString().split('T')[0]))
                      .reduce((sum, c) => sum + c.amount, 0)
                      .toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="p-8 flex-1 grid grid-cols-1 lg:grid-cols-3 gap-8 overflow-hidden">
                {/* Formulario de Salida */}
                <div className="lg:col-span-1 space-y-6">
                  <div className="bg-red-50 p-8 rounded-[2rem] border-2 border-red-100 shadow-inner">
                    <h3 className="text-xl font-black text-red-900 uppercase mb-6 flex items-center gap-2">
                       <Plus size={20} /> Nueva Salida
                    </h3>
                    
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase text-red-700 tracking-widest pl-1">Monto de Salida</label>
                        <div className="relative">
                          <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-red-400" size={24} />
                          <input 
                            type="number"
                            value={cashOutForm.amount || ''}
                            onChange={(e) => setCashOutForm({...cashOutForm, amount: e.target.value})}
                            placeholder="0.00"
                            className="w-full bg-white border-2 border-red-200 rounded-2xl p-4 pl-12 text-2xl font-black text-gray-800 focus:border-red-500 outline-none transition-all shadow-sm"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase text-red-700 tracking-widest pl-1">Concepto / Descripción</label>
                        <input 
                          type="text"
                          value={cashOutForm.description || ''}
                          onChange={(e) => setCashOutForm({...cashOutForm, description: e.target.value})}
                          placeholder="Ej: Pago de Luz local..."
                          className="w-full bg-white border-2 border-red-200 rounded-2xl p-4 font-bold text-gray-800 focus:border-red-500 outline-none transition-all shadow-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase text-red-700 tracking-widest pl-1">Categoría</label>
                        <select 
                          value={cashOutForm.category}
                          onChange={(e) => setCashOutForm({...cashOutForm, category: e.target.value})}
                          className="w-full bg-white border-2 border-red-200 rounded-2xl p-4 font-bold text-gray-800 focus:border-red-500 outline-none transition-all shadow-sm appearance-none cursor-pointer"
                        >
                          {cashOutCategories.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </div>

                      <button 
                        onClick={handleSaveCashOut}
                        className="w-full bg-red-600 text-white py-5 rounded-2xl font-black text-xl uppercase tracking-widest shadow-[0_8px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-3 mt-4"
                      >
                        <Save size={24} /> Registrar Salida
                      </button>
                    </div>
                  </div>

                  <div className="bg-blue-50 p-6 rounded-[2rem] border-2 border-blue-100">
                    <div className="flex items-center gap-3 text-blue-800 mb-2">
                       <Info size={20} />
                       <span className="font-black text-sm uppercase">Nota Importante</span>
                    </div>
                    <p className="text-xs font-bold text-blue-600 opacity-80 leading-relaxed">
                      Todas las salidas de dinero quedan registradas con la fecha, hora y cajero responsable. Este monto será restado automáticamente del balance esperado en el corte de caja.
                    </p>
                  </div>
                </div>

                {/* Lista de Salidas Recientes */}
                <div className="lg:col-span-2 flex flex-col min-h-0 bg-gray-50 rounded-[2.5rem] border-2 border-gray-100 overflow-hidden shadow-inner">
                  <div className="p-8 border-b-2 border-gray-100 flex justify-between items-center bg-white">
                    <h3 className="text-2xl font-black text-gray-800 uppercase italic tracking-tighter">Historial de Salidas</h3>
                    <div className="flex bg-gray-100 p-1 rounded-xl">
                       <button className="px-4 py-1.5 rounded-lg bg-white shadow-sm font-black text-xs uppercase text-red-600">Recientes</button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    {cashOutsList.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full opacity-20 py-20">
                         <ArrowUpCircle size={100} strokeWidth={1} />
                         <p className="text-3xl font-black uppercase mt-4">Sin salidas registradas</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {cashOutsList.map((co, idx) => (
                          <motion.div 
                            key={co.id}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className="bg-white p-6 rounded-3xl border-2 border-gray-100 flex items-center justify-between group hover:border-red-300 transition-all shadow-sm"
                          >
                            <div className="flex items-center gap-5">
                              <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center text-red-600 shadow-inner group-hover:bg-red-100 transition-colors">
                                <ArrowUpCircle size={28} />
                              </div>
                              <div>
                                <div className="text-xs font-black uppercase text-red-600 tracking-widest mb-1">{co.category}</div>
                                <div className="text-lg font-black text-gray-800 uppercase tracking-tight leading-tight">{co.description}</div>
                                <div className="flex items-center gap-3 mt-1">
                                  <div className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
                                    <Calendar size={10} /> {new Date(co.date).toLocaleString()}
                                  </div>
                                  <div className="w-1 h-1 bg-gray-300 rounded-full" />
                                  <div className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
                                    <User size={10} /> {co.cashier}
                                  </div>
                                </div>
                              </div>
                            </div>
                            <div className="text-right flex flex-col items-end gap-2">
                              <div>
                                <div className="text-2xl font-black text-red-600">-${co.amount.toFixed(2)}</div>
                                <div className="text-[9px] font-black uppercase text-gray-300 tracking-widest">Efectivo Pagado</div>
                              </div>
                              <button 
                                onClick={() => handlePrintCashOut(co)}
                                className="bg-gray-100 hover:bg-red-100 text-gray-400 hover:text-red-600 p-2 rounded-xl transition-all flex items-center gap-2 group/print"
                                title="Imprimir Recibo"
                              >
                                <span className="text-[9px] font-black uppercase opacity-0 group-hover/print:opacity-100 transition-opacity">Imprimir</span>
                                <Printer size={16} />
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : currentView === 'inventario' ? (
            <motion.div
              key="inventario-view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full bg-white rounded-[2.5rem] shadow-2xl border-4 border-yellow-400 overflow-hidden flex flex-col min-h-[500px] sm:min-h-[700px]"
            >
              {/* Header Técnico */}
              <div className="bg-red-700 p-6 flex flex-col md:flex-row justify-between items-center gap-4 text-white">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setCurrentView('ventas')}
                    className="bg-red-800 hover:bg-red-900 text-white px-3.5 py-2 rounded-xl text-xs uppercase font-black transition-all border border-red-500 hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                    title="Volver a Ventas"
                  >
                    <ArrowLeft size={16} />
                    <span>Volver a Ventas</span>
                  </button>
                  <div className="bg-yellow-400 p-3 rounded-2xl shadow-lg rotate-3 text-red-700">
                    <ClipboardList size={32} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black italic tracking-tighter uppercase leading-none">Control de Inventario</h2>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-red-200 mt-1">Gestión Centralizada de Existencias</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto">
                  <div className="relative flex-1 md:w-80">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-red-400" size={20} />
                    <input 
                      type="text"
                      placeholder="BUSCAR POR NOMBRE O CÓDIGO..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-red-800 border-2 border-red-600 rounded-2xl py-3 pl-12 pr-4 font-black uppercase text-xs text-white placeholder:text-red-400 outline-none focus:border-yellow-400 transition-all shadow-inner"
                    />
                  </div>
                </div>
              </div>

              {/* Stats Bar */}
              <div className="grid grid-cols-2 md:grid-cols-4 border-b-4 border-gray-100 bg-gray-50">
                {[
                  { label: 'Productos Totales', value: productsList.length, icon: Package, color: 'text-blue-600' },
                  { label: 'En Inventario', value: productsList.reduce((acc, p) => acc + (p.stock || 0), 0), icon: Barcode, color: 'text-indigo-600' },
                  { label: 'Inversión Total', value: productsList.reduce((acc, p) => acc + (p.stock * (p.costPrice || 0)), 0), icon: DollarSign, color: 'text-emerald-600', prefix: '$' },
                  { label: 'Stock Crítico', value: lowStockProducts.length, icon: AlertTriangle, color: 'text-red-600' },
                ].map((stat, i) => (
                  <div key={i} className={`p-6 flex flex-col items-center justify-center text-center min-w-0 ${i < 3 ? 'border-r-2 border-gray-100' : ''}`}>
                    <stat.icon size={20} className={`${stat.color} mb-2 flex-shrink-0`} />
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1 truncate w-full">{stat.label}</p>
                    <p className={`text-xl md:text-2xl font-black ${stat.color} truncate w-full`} title={`${stat.prefix || ''}${stat.value}`}>
                      {stat.prefix}{typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Data Grid */}
              <div className="flex-1 overflow-auto custom-scrollbar">
                <table className="w-full border-collapse">
                  <thead className="sticky top-0 bg-white z-10 shadow-sm">
                    <tr className="border-b-2 border-gray-100">
                      <th className="p-4 text-left font-serif italic text-[11px] uppercase text-gray-300 tracking-[0.1em]">Cód./Ref</th>
                      <th className="p-4 text-left font-serif italic text-[11px] uppercase text-gray-300 tracking-[0.1em]">Descripción del Producto</th>
                      <th className="p-4 text-center font-serif italic text-[11px] uppercase text-gray-300 tracking-[0.1em]">Depto.</th>
                      <th className="p-4 text-right font-serif italic text-[11px] uppercase text-gray-300 tracking-[0.1em]">Costo (DOP)</th>
                      <th className="p-4 text-right font-serif italic text-[11px] uppercase text-gray-300 tracking-[0.1em]">Venta (DOP)</th>
                      <th className="p-4 text-center font-serif italic text-[11px] uppercase text-gray-300 tracking-[0.1em]">Existencia</th>
                      <th className="p-4 text-right font-serif italic text-[11px] uppercase text-gray-300 tracking-[0.1em]">Valor Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productsList
                      .filter(p => {
                        const q = searchTerm.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          (p.name || '').toLowerCase().includes(q) ||
                          (p.description || '').toLowerCase().includes(q) ||
                          (p.barcode || '').toString().toLowerCase().includes(q) ||
                          String(p.id).toLowerCase().includes(q)
                        );
                      })
                      .map((product) => (
                      <tr 
                        key={String(product.id)}
                        className="border-b border-gray-50 hover:bg-yellow-50 transition-colors group cursor-pointer"
                        onClick={() => {
                          setProductForm({
                            barcode: product.barcode || product.id.toString(),
                            description: product.description || product.name,
                            sellType: product.sellType || 'unit',
                            costPrice: product.costPrice || 0,
                            sellPrice: product.sellPrice || product.price,
                            wholesalePrice: product.wholesalePrice || 0,
                            department: product.department || product.category,
                            useInventory: product.useInventory !== undefined ? product.useInventory : true,
                            currentStock: product.currentStock !== undefined ? product.currentStock : product.stock,
                            minStock: product.minStock || 5,
                            image: product.image || null
                          });
                          setEditingProductId(product.id);
                          setProductMode('modificar');
                          setCurrentView('productos');
                        }}
                      >
                        <td className="p-4 font-mono text-[10px] text-gray-400">#{product.barcode || product.id}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center text-gray-300 overflow-hidden shrink-0">
                               {product.image ? (
                                 <img src={product.image} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                               ) : <Package size={20} />}
                            </div>
                            <span className="font-black text-xs text-gray-700 uppercase tracking-tight truncate" title={product.name || product.description}>{product.name || product.description}</span>
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          <span className="text-[9px] font-black bg-gray-100 px-3 py-1 rounded-full text-gray-500 uppercase">{product.category || product.department || 'General'}</span>
                        </td>
                        <td className="p-4 text-right font-mono text-xs text-gray-500">${(product.costPrice || 0).toFixed(2)}</td>
                        <td className="p-4 text-right font-black text-xs text-green-600">${(product.price || 0).toFixed(2)}</td>
                        <td className="p-4 text-center">
                          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full font-black text-xs ${
                            (product.stock || 0) <= (product.minStock || 0) 
                            ? 'bg-red-100 text-red-600' 
                            : 'bg-green-100 text-green-600'
                          }`}>
                            {product.stock || 0}
                            {(product.stock || 0) <= (product.minStock || 0) && <AlertTriangle size={12} className="animate-pulse" />}
                          </div>
                        </td>
                        <td className="p-4 text-right font-black text-gray-800 text-sm">
                          ${((product.stock || 0) * (product.price || 0)).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Footer Acciones */}
              <div className="p-6 bg-gray-50 flex justify-between items-center border-t-2 border-gray-100">
                <div className="hidden md:block">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] italic">
                    Haga clic en un producto para modificar o ajustar stock
                  </p>
                </div>
                <div className="flex gap-4">
                   <button 
                     onClick={handlePrintInventoryReport}
                     className="bg-white border-2 border-gray-200 p-4 rounded-2xl hover:bg-gray-100 transition-all font-black text-gray-600 flex items-center gap-2 text-xs uppercase"
                   >
                     <Printer size={20} /> Imprimir Reporte
                   </button>
                   <button 
                     onClick={() => setCurrentView('productos')}
                     className="bg-yellow-400 text-red-700 px-8 py-4 rounded-2xl font-black text-xs uppercase shadow-[0_4px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none transition-all flex items-center gap-2"
                   >
                     <Plus size={20} /> Agregar Mercancía
                   </button>
                </div>
              </div>
            </motion.div>
          ) : currentView === 'usuarios' && !isDemoMode && !isTrialAccount ? (
            <motion.div
              key="usuarios-view"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full bg-white rounded-[2.5rem] shadow-2xl border-4 border-yellow-400 p-8 min-h-[500px] sm:min-h-[600px] flex flex-col"
            >
              {/* Selector de Sub-pestañas: Acceso VS Personal */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 pb-6 border-b-2 border-gray-100">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setCurrentView('ventas')}
                    className="bg-yellow-400 hover:bg-yellow-300 text-red-800 p-2.5 sm:px-4 sm:py-2.5 rounded-2xl flex items-center gap-2 font-black text-xs uppercase tracking-wider border-2 border-red-800 shadow-md hover:scale-105 active:scale-95 transition-all shrink-0 cursor-pointer"
                    title="Volver a Ventas"
                  >
                    <ArrowLeft size={18} />
                    <span className="hidden sm:inline">Volver a Ventas</span>
                  </button>
                  <div>
                    <h2 className="text-3xl sm:text-4xl font-black text-red-700 uppercase italic tracking-tighter">
                      {userSubTab === 'usuarios' ? 'Gestión de Accesos' : 'Personal de Trabajo'}
                    </h2>
                    <p className="text-gray-400 font-bold uppercase tracking-widest text-[10px] mt-1 italic">
                      {userSubTab === 'usuarios' 
                        ? 'Control de acceso y permisos granulares para el personal del sistema' 
                        : 'Registro de información, áreas y fotos de todo tu personal de trabajo'}
                    </p>
                  </div>
                </div>
                
                {/* Botones de Cambio de Pestaña */}
                <div className="flex bg-gray-100 p-1.5 rounded-2xl border border-gray-200">
                  <button
                    onClick={() => setUserSubTab('usuarios')}
                    className={`px-5 py-2.5 rounded-xl font-black uppercase text-xs transition-all flex items-center gap-2 ${
                      userSubTab === 'usuarios'
                        ? 'bg-red-600 text-white shadow-md font-black'
                        : 'text-gray-500 hover:text-gray-800 font-bold'
                    }`}
                  >
                    <Lock size={14} /> Acceso al Sistema
                  </button>
                  <button
                    onClick={() => setUserSubTab('personal')}
                    className={`px-5 py-2.5 rounded-xl font-black uppercase text-xs transition-all flex items-center gap-2 ${
                      userSubTab === 'personal'
                        ? 'bg-red-600 text-white shadow-md font-black'
                        : 'text-gray-500 hover:text-gray-800 font-bold'
                    }`}
                  >
                    <Briefcase size={14} /> Personal de Trabajo
                  </button>
                </div>
              </div>

              {/* Subpestaña 1: Usuarios con Acceso */}
              {userSubTab === 'usuarios' && (
                <div className="flex-1 flex flex-col">
                  {/* Encabezado original con botón de Nuevo Usuario */}
                  <div className="flex justify-between items-center mb-10">
                    <div>
                      <h3 className="text-2xl font-black text-gray-800 uppercase italic tracking-tighter">Usuarios Registrados</h3>
                      <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">Cajeros e instructores con PIN asignado</p>
                    </div>
                    <button 
                      onClick={() => {
                        setUserMode('nuevo');
                        setUserForm({
                          id: 0,
                          name: '',
                          username: '',
                          pin: '',
                          role: 'cajero',
                          active: true,
                          permissions: {
                            canManageProducts: false,
                            canManageInventory: false,
                            canManageCustomers: true,
                            canViewSales: false,
                            canDeleteSales: false,
                            canViewFinances: false,
                            canPerformCorte: false,
                            canManageSettings: false,
                            canManageUsers: false,
                            canManageSalidas: true,
                            canEditPrices: false,
                          }
                        });
                        setShowUserDialog(true);
                      }}
                      className="bg-red-600 text-white px-8 py-5 rounded-[2rem] font-black hover:bg-red-700 transition-all shadow-[0_8px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none flex items-center gap-3"
                    >
                      <Plus size={24} /> NUEVO USUARIO
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {usersList.map(user => (
                      <div key={user.id} className="bg-gray-50 border-4 border-gray-100 rounded-[2.5rem] p-8 flex flex-col justify-between group hover:border-yellow-400 transition-all relative overflow-hidden">
                        {user.role === 'admin' && (
                          <div className="absolute top-0 right-0 p-3 bg-red-100 text-red-600 rounded-bl-3xl">
                            <Shield size={16} />
                          </div>
                        )}
                        
                        <div className="mb-6">
                          <div className="flex items-center gap-4 mb-4">
                            <div className="bg-white p-4 rounded-3xl shadow-sm border-2 border-gray-100 text-red-600">
                              <User size={32} />
                            </div>
                            <div>
                              <h4 className="font-black text-xl text-gray-800 uppercase italic tracking-tighter truncate w-40">{user.name}</h4>
                              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
                                <Key size={10} /> @{user.username}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <span className={`text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${user.role === 'admin' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                              {user.role}
                            </span>
                            <span className={`text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${user.active ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-500'}`}>
                              {user.active ? 'Activo' : 'Suspendido'}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="bg-white rounded-2xl p-4 border-2 border-gray-100">
                            <h5 className="text-[8px] font-black uppercase tracking-[0.2em] text-gray-400 mb-3 italic">Permisos Activos:</h5>
                            <div className="flex flex-wrap gap-1">
                              {Object.entries(user.permissions).filter(([_, val]) => val).slice(0, 4).map(([key]) => (
                                <span key={key} className="bg-gray-100 px-2 py-0.5 rounded text-[8px] font-bold text-gray-500 uppercase">
                                  {key.replace('can', '').replace(/([A-Z])/g, ' $1')}
                                </span>
                              ))}
                              {Object.values(user.permissions).filter(v => v).length > 4 && (
                                <span className="text-[8px] font-black text-red-400 ml-1">+{Object.values(user.permissions).filter(v => v).length - 4} más</span>
                              )}
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <button 
                              onClick={() => {
                                setUserMode('editar');
                                setUserForm(user);
                                setShowUserDialog(true);
                              }}
                              className="flex-1 bg-white border-2 border-gray-200 py-4 rounded-2xl font-black text-xs uppercase text-gray-700 hover:bg-yellow-400 hover:border-yellow-500 hover:text-red-700 transition-all flex items-center justify-center gap-2"
                            >
                              <Shield size={16} /> Configurar Acceso
                            </button>
                            {(currentUser?.role === 'admin' || currentUser?.permissions.canManageUsers) && user.role !== 'admin' && (
                              <button 
                                onClick={() => deleteUser(user.id)}
                                className="w-14 bg-red-50 border-2 border-red-100 rounded-2xl flex items-center justify-center text-red-650 hover:bg-red-600 hover:text-white hover:border-red-700 transition-all shadow-sm"
                                title="Eliminar Usuario"
                              >
                                <Trash2 size={20} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Card Vacía / Invitar */}
                    <div 
                      onClick={() => {
                        setUserMode('nuevo');
                        setShowUserDialog(true);
                      }}
                      className="bg-white border-4 border-dashed border-gray-200 rounded-[2.5rem] p-8 flex flex-col items-center justify-center text-center cursor-pointer hover:border-red-300 hover:bg-red-50 transition-all group lg:min-h-[300px]"
                    >
                      <div className="bg-gray-50 p-6 rounded-full text-gray-300 group-hover:scale-110 group-hover:text-red-300 transition-all mb-4">
                        <Plus size={48} />
                      </div>
                      <p className="font-black text-gray-300 uppercase tracking-widest text-xs group-hover:text-red-400">Añadir otro cajero</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Subpestaña 2: Personal de Trabajo */}
              {userSubTab === 'personal' && (
                <div className="flex-1 flex flex-col">
                  {/* Barra de Filtros y Acciones */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div className="flex flex-wrap items-center gap-3 flex-1">
                      {/* Campo de Búsqueda */}
                      <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input 
                          type="text"
                          placeholder="Buscar personal..."
                          value={employeeSearch}
                          onChange={(e) => setEmployeeSearch(e.target.value)}
                          className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl pl-12 pr-4 py-4 font-bold text-xs text-gray-700 outline-none focus:border-yellow-400 transition-all"
                        />
                      </div>
                      
                      {/* Dropdown de Filtrar por Área */}
                      <select 
                        value={selectedAreaFilter}
                        onChange={(e) => setSelectedAreaFilter(e.target.value)}
                        className="bg-gray-50 border-2 border-gray-100 rounded-xl px-4 py-4 font-black uppercase text-[10px] tracking-wider text-gray-600 outline-none"
                      >
                        <option value="Todos">Todas las Áreas</option>
                        {employeeAreas.map(area => (
                          <option key={area} value={area}>{area}</option>
                        ))}
                      </select>

                      {/* Botón Gestión de Áreas */}
                      <button 
                        onClick={() => setShowAreaManager(!showAreaManager)}
                        className={`border-2 p-4 rounded-xl font-black text-[10px] uppercase tracking-wider flex items-center gap-2 transition-all ${
                          showAreaManager 
                            ? 'bg-yellow-50 text-yellow-750 border-yellow-400' 
                            : 'bg-white text-gray-500 border-gray-200'
                        }`}
                      >
                        <Tag size={14} /> {showAreaManager ? 'Cerrar Áreas' : 'Gestionar Áreas'}
                      </button>
                    </div>

                    {/* Registrar nuevo Empleado Button */}
                    <button 
                      onClick={() => {
                        setEmployeeMode('nuevo');
                        setEmployeeForm({
                          id: 0,
                          name: '',
                          phone: '',
                          address: '',
                          photo: null,
                          area: employeeAreas[0] || 'Caja',
                          active: true
                        });
                        setShowEmployeeDialog(true);
                      }}
                      className="bg-yellow-400 text-red-750 font-black hover:bg-yellow-500 transition-all border-4 border-yellow-300 hover:border-yellow-400 px-6 py-4 rounded-3xl flex items-center justify-center gap-2 text-xs uppercase shadow-sm"
                    >
                      <Plus size={20} /> REGISTRAR EMPLEADO
                    </button>
                  </div>

                  {/* Panel de Gestión de Áreas */}
                  <AnimatePresence>
                    {showAreaManager && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-gray-50 rounded-3xl border-2 border-gray-200 p-6 mb-8 text-left overflow-hidden"
                      >
                        <div className="flex justify-between items-center mb-4">
                          <h4 className="text-sm font-black text-gray-800 uppercase italic tracking-tighter flex items-center gap-2">
                            <Tag size={16} className="text-yellow-600" /> Libertad de Crear Áreas de Trabajo
                          </h4>
                          <button 
                            onClick={() => setShowAreaManager(false)}
                            className="text-gray-400 hover:text-gray-600 text-xs font-black uppercase"
                          >
                            [Cerrar]
                          </button>
                        </div>
                        
                        <div className="flex flex-wrap gap-2 mb-6">
                          {employeeAreas.map((area) => {
                            const count = employeesList.filter(emp => emp.area === area).length;
                            return (
                              <div key={area} className="bg-white border-2 border-gray-100 rounded-xl px-4 py-2 flex items-center gap-3">
                                <div>
                                  <span className="font-black text-gray-700 text-xs uppercase block">{area}</span>
                                  <span className="text-[9px] font-bold text-gray-400 leading-none">{count} {count === 1 ? 'empleado' : 'empleados'}</span>
                                </div>
                                
                                {employeeAreas.length > 1 && (
                                  <button
                                    onClick={() => {
                                      if (count > 0) {
                                        showMessage(`No se puede eliminar el área "${area}" porque tiene empleados asignados.`, 'error');
                                        return;
                                      }
                                      setConfirmDialog({
                                        text: `¿Estás seguro de que deseas eliminar permanentemente el área "${area}"?`,
                                        onConfirm: () => {
                                          setEmployeeAreas(prev => prev.filter(a => a !== area));
                                          showMessage('Área de trabajo eliminada', 'success');
                                        }
                                      });
                                    }}
                                    className="text-red-500 hover:text-white hover:bg-red-500 w-5 h-5 flex items-center justify-center rounded-md transition-all font-black text-[10px]"
                                    title="Eliminar Área"
                                  >
                                    ✕
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex gap-2 max-w-sm">
                          <input 
                            type="text"
                            placeholder="Ej: Cocina, Entrega, Limpieza..."
                            value={newAreaName}
                            onChange={(e) => setNewAreaName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (!newAreaName.trim()) return;
                                const normalized = newAreaName.trim();
                                if (employeeAreas.map(a => a.toLowerCase()).includes(normalized.toLowerCase())) {
                                  showMessage('Esta área ya existe', 'error');
                                  return;
                                }
                                setEmployeeAreas(prev => [...prev, normalized]);
                                setNewAreaName('');
                                showMessage(`Área "${normalized}" creada correctamente`, 'success');
                              }
                            }}
                            className="flex-1 bg-white border-2 border-gray-100 rounded-xl p-2 font-bold text-xs uppercase outline-none focus:border-yellow-400"
                          />
                          <button 
                            onClick={() => {
                              if (!newAreaName.trim()) {
                                showMessage('Indique el nombre del área', 'error');
                                return;
                              }
                              const normalized = newAreaName.trim();
                              if (employeeAreas.map(a => a.toLowerCase()).includes(normalized.toLowerCase())) {
                                showMessage('Esta área ya existe', 'error');
                                return;
                              }
                              setEmployeeAreas(prev => [...prev, normalized]);
                              setNewAreaName('');
                              showMessage(`Área "${normalized}" creada correctamente`, 'success');
                            }}
                            className="bg-yellow-400 text-red-750 px-4 py-2 rounded-xl font-black text-xs uppercase border border-yellow-500 hover:bg-yellow-500 transition-all"
                          >
                            + CREAR ÁREA
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Grid de Empleados */}
                  {filteredEmployees.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                      {filteredEmployees.map((emp) => (
                        <div 
                          key={emp.id} 
                          className={`bg-gray-50 border-4 rounded-[2.5rem] p-8 flex flex-col justify-between group hover:border-yellow-400 transition-all relative overflow-hidden ${
                            emp.active ? 'border-gray-100' : 'border-gray-200 opacity-60'
                          }`}
                        >
                          <div className="absolute top-0 right-0 py-3 px-4 bg-yellow-50 text-yellow-750 rounded-bl-3xl border-l border-b border-yellow-100 text-[10px] font-black uppercase tracking-wider">
                            {emp.area}
                          </div>

                          <div className="mb-6 flex items-start gap-4">
                            {/* Foto del Empleado */}
                            <div className="w-20 h-20 rounded-3xl overflow-hidden shrink-0 border-2 border-white shadow-md bg-white flex items-center justify-center text-gray-350">
                              {emp.photo ? (
                                <img src={emp.photo} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <div className="font-black text-xl text-yellow-600 bg-yellow-50 w-full h-full flex items-center justify-center uppercase select-none">
                                  {emp.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <h4 className="font-black text-lg text-gray-800 uppercase italic tracking-tighter truncate leading-tight mb-2" title={emp.name}>
                                {emp.name}
                              </h4>
                              <div className="space-y-1">
                                <p className="text-[10px] font-bold text-gray-500 uppercase flex items-center gap-1.5 truncate">
                                  <Phone size={11} className="text-gray-400 shrink-0" />
                                  <span>{emp.phone || 'Sin número'}</span>
                                </p>
                                <p className="text-[10px] font-bold text-gray-500 uppercase flex items-start gap-1.5 line-clamp-2" title={emp.address}>
                                  <MapPin size={11} className="text-gray-400 shrink-0 mt-0.5" />
                                  <span>{emp.address || 'Sin dirección'}</span>
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Acciones del Empleado */}
                          <div className="space-y-4">
                            <div className="flex gap-2">
                              <button 
                                onClick={() => {
                                  setEmployeeMode('editar');
                                  setEmployeeForm(emp);
                                  setShowEmployeeDialog(true);
                                }}
                                className="flex-1 bg-white border-2 border-gray-200 py-4 rounded-xl font-black text-xs uppercase text-gray-700 hover:bg-yellow-400 hover:border-yellow-500 hover:text-red-750 transition-all flex items-center justify-center gap-2"
                              >
                                <Briefcase size={14} /> Editar Personal
                              </button>
                              <button 
                                onClick={() => deleteEmployee(emp.id)}
                                className="w-14 bg-red-50 border-2 border-red-100 rounded-xl flex items-center justify-center text-red-650 hover:bg-red-600 hover:text-white hover:border-red-750 transition-all"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex-1 bg-gray-50 rounded-[2.5rem] border-4 border-dashed border-gray-100 p-12 flex flex-col items-center justify-center text-center">
                      <Briefcase size={64} className="text-gray-300 mb-4" />
                      <h5 className="font-black text-gray-400 uppercase tracking-widest text-sm">No hay personal registrado</h5>
                      <p className="text-xs font-bold text-gray-400 max-w-sm mt-1">
                        {employeeSearch || selectedAreaFilter !== 'Todos'
                          ? 'Intente modificar los términos de búsqueda o los filtros actuales.'
                          : 'Registre los detalles de sus empleados con fotos, áreas personalizadas y números de contacto para mantener un control organizativo.'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-auto pt-10 text-center flex flex-col sm:flex-row justify-center items-center gap-4">
                <button 
                  onClick={() => setCurrentView('ventas')}
                  className="bg-green-500 text-white px-12 py-5 rounded-3xl font-black text-xl shadow-[0_8px_0_0_rgba(21,128,61,1)] active:translate-y-1 active:shadow-none transition-all w-full sm:w-auto"
                >
                  VOLVER A VENTAS
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="placeholder-view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full bg-white rounded-[2.5rem] shadow-2xl border-4 border-yellow-400 p-8 sm:p-14 flex flex-col items-center justify-center text-center min-h-[600px] relative"
            >
              <div className="w-full flex justify-start mb-6">
                <button
                  onClick={() => setCurrentView('ventas')}
                  className="bg-yellow-400 hover:bg-yellow-300 text-red-800 px-4 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider shadow-md transition-all hover:scale-105 active:scale-95 flex items-center gap-2 border-2 border-red-800 cursor-pointer"
                  title={t.backToSalesBtn}
                >
                  <ArrowLeft size={18} />
                  <span>{t.backToSalesBtn}</span>
                </button>
              </div>

              <div className="bg-yellow-100 p-10 rounded-full mb-8 text-yellow-600">
                {currentView === 'clientes' && <Users size={120} />}
                {currentView === 'config' && <Settings size={120} />}
              </div>
              <h2 className="text-5xl font-black text-red-700 uppercase mb-4">{t.moduleOf} {currentView}</h2>
              <p className="text-xl font-bold text-gray-400 max-w-md">
                {t.moduleInDev}
              </p>
              {currentView === 'config' && (
                <div className="mt-8 space-y-6 w-full max-w-md">
                  {isSuperAdmin && (
                    <div className="bg-red-600 p-6 rounded-3xl border-4 border-red-200 shadow-xl text-left scale-105 mb-10 overflow-hidden relative">
                       {/* Efecho de brillo Master */}
                       <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-yellow-400 to-transparent animate-pulse" />
                       
                       <h3 className="text-xl font-black text-white uppercase italic tracking-tighter mb-4 flex items-center gap-4">
                           <div className="bg-yellow-400 p-2 rounded-xl text-red-700 shadow-lg">
                              <Shield size={24} />
                           </div>
                           PANEL MAESTRO (SOPORTE)
                       </h3>
                       
                       <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                          {allBusinesses.length === 0 ? (
                             <p className="text-red-200 font-bold text-center py-4 italic text-xs">No hay negocios registrados aún</p>
                          ) : (
                             allBusinesses.map((bus) => {
                               const endDate = bus.subscriptionEndDate ? new Date(bus.subscriptionEndDate) : null;
                               const isValidDate = !!(endDate && !isNaN(endDate.getTime()));
                               const nowMs = Date.now();
                               const diffMs = isValidDate && endDate ? endDate.getTime() - nowMs : -1;
                               const isManuallySuspended = bus.status === 'expired';
                               const isExpired = isManuallySuspended || !isValidDate || diffMs <= 0;
                               const daysRemaining = isValidDate ? Math.ceil(diffMs / (1000 * 60 * 60 * 24)) : 0;
                               const isTrial = !isExpired && bus.status === 'trial';
                               const countdownText = isManuallySuspended
                                 ? 'Acceso pausado'
                                 : !isValidDate
                                   ? 'Sin fecha'
                                   : isExpired
                                     ? (daysRemaining === 0 ? 'Vence hoy' : `Vencido hace ${Math.abs(daysRemaining)} ${Math.abs(daysRemaining) === 1 ? 'día' : 'días'}`)
                                     : daysRemaining === 1
                                       ? 'Queda 1 día'
                                       : `Quedan ${daysRemaining} días`;
                               const badgeClass = isExpired
                                 ? 'bg-red-400 text-red-950 border border-red-300'
                                 : isTrial
                                   ? 'bg-yellow-300 text-red-900 border border-yellow-200'
                                   : 'bg-green-400 text-green-950 border border-green-300';
                               const badgeLabel = isManuallySuspended ? 'Suspendido' : isExpired ? 'Vencido' : isTrial ? 'Prueba' : 'Activo';
                               const countdownClass = isExpired
                                 ? 'text-red-200'
                                 : daysRemaining <= 7
                                   ? 'text-yellow-300'
                                   : 'text-green-200';
                               return (
                                 <div key={bus.id} className="bg-white/10 p-4 rounded-2xl border border-white/20 backdrop-blur-sm group hover:bg-white/20 transition-all">
                                   <div className="flex justify-between items-start gap-2 mb-2">
                                     <div className="min-w-0">
                                       <p className="font-black text-white truncate text-sm uppercase italic tracking-tighter">{bus.name || 'Sin Nombre'}</p>
                                       <p className="text-[9px] font-bold text-red-200 truncate">{bus.email}</p>
                                     </div>
                                     <div className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase shrink-0 ${badgeClass}`}>
                                       {badgeLabel}
                                     </div>
                                   </div>

                                   <div className="flex flex-col gap-2.5 mt-3 pt-3 border-t border-white/10">
                                     <div className="flex items-end justify-between gap-2">
                                       <div className="min-w-0">
                                         <p className="text-[8px] font-black text-white/50 uppercase tracking-widest">Expira:</p>
                                         <p className="text-xs font-black text-white">
                                           {isValidDate && endDate ? endDate.toLocaleDateString() : 'N/A'}
                                         </p>
                                       </div>
                                       <p className={`text-[11px] font-black uppercase tracking-tight ${countdownClass}`}>
                                         {countdownText}
                                       </p>
                                     </div>
                                     <div className="flex gap-1.5">
                                       <button
                                         onClick={() => setTrialDays(bus.id, 7)}
                                         className="bg-white/20 text-white px-2.5 py-2 rounded-xl text-[9px] font-black uppercase hover:bg-white/30 active:translate-y-0.5 transition-all"
                                         title="Reiniciar como prueba de 7 días desde hoy"
                                       >
                                         7 Días
                                       </button>
                                       <button
                                         onClick={() => updateSubscription(bus.id, 30)}
                                         className="flex-1 bg-green-500 text-white px-2.5 py-2 rounded-xl text-[9px] font-black uppercase hover:bg-green-400 shadow-lg shadow-green-900/20 active:translate-y-0.5 transition-all"
                                       >
                                         +30 Días
                                       </button>
                                       <button
                                         onClick={() => updateSubscription(bus.id, 365)}
                                         className="flex-1 bg-yellow-400 text-red-700 px-2.5 py-2 rounded-xl text-[9px] font-black uppercase hover:bg-yellow-300 shadow-lg shadow-yellow-900/20 active:translate-y-0.5 transition-all"
                                       >
                                         +1 Año
                                       </button>
                                     </div>
                                     <button
                                       onClick={() => toggleBusinessStatus(bus.id, !isExpired)}
                                       className={`w-full py-2 rounded-xl text-[9px] font-black uppercase tracking-wider active:translate-y-0.5 transition-all border ${
                                         isExpired
                                           ? 'bg-emerald-500 hover:bg-emerald-400 text-white border-emerald-300'
                                           : 'bg-red-900/80 hover:bg-red-950 text-red-100 border-red-300/40'
                                       }`}
                                     >
                                       {isExpired ? 'Reactivar Acceso' : 'Suspender Acceso'}
                                     </button>
                                   </div>
                                 </div>
                               );
                             })
                          )}
                       </div>
                       
                       <div className="mt-4 pt-4 border-t border-white/20 flex items-center justify-between">
                          <p className="text-[9px] font-black text-red-200 uppercase tracking-widest">Total Clientes: {allBusinesses.length}</p>
                          <div className="flex items-center gap-1 text-yellow-400 font-bold italic text-[9px]">
                             <Zap size={10} /> Soporte Técnico VIP
                          </div>
                       </div>
                    </div>
                  )}

                  {/* Configuración de Idioma del Sistema */}
                  <div className="bg-white p-6 rounded-3xl border-2 border-gray-100 shadow-sm text-left">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xl font-black text-gray-800 uppercase italic tracking-tighter flex items-center gap-2">
                        <Globe size={22} className="text-red-600" /> {t.systemLanguage}
                      </h3>
                      <span className="text-[10px] bg-red-100 text-red-700 font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                        {currentLanguage.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-gray-400 mb-5 italic">
                      {t.installLanguageNote}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {LANGUAGES.map((lang) => {
                        const isSelected = currentLanguage === lang.code;
                        return (
                          <button
                            key={lang.code}
                            type="button"
                            onClick={() => handleSetLanguage(lang.code)}
                            className={`p-4 rounded-2xl border-2 font-black transition-all flex flex-col items-center justify-center gap-2 cursor-pointer ${
                              isSelected
                                ? 'border-red-600 bg-red-50 text-red-800 shadow-md ring-2 ring-red-200 -translate-y-0.5'
                                : 'border-gray-200 bg-gray-50/60 text-gray-700 hover:border-gray-300 hover:bg-white'
                            }`}
                          >
                            <span className="text-3xl">{lang.flag}</span>
                            <div className="text-center">
                              <span className="text-xs block font-black">{lang.nativeName}</span>
                              <span className="text-[9px] text-gray-400 uppercase tracking-widest">{lang.name}</span>
                            </div>
                            {isSelected ? (
                              <span className="text-[9px] bg-red-600 text-white px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider">
                                {t.activeBadge}
                              </span>
                            ) : (
                              <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">
                                {t.changeBadge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border-2 border-gray-100 shadow-sm text-left">
                    <h3 className="text-xl font-black text-gray-800 uppercase italic tracking-tighter mb-4 flex items-center gap-2">
                        <Lock size={20} className="text-blue-500" /> {t.dataSync}
                    </h3>
                    {!fbUser ? (
                        <div className="bg-blue-50 p-6 rounded-2xl border-2 border-blue-100 flex flex-col items-center text-center">
                            <CloudOff size={48} className="text-blue-300 mb-4" />
                            <p className="text-sm font-bold text-blue-700 leading-tight mb-4">
                                {t.dataSyncDesc}
                            </p>
                            <button 
                                onClick={() => setShowCloudModal(true)}
                                className="w-full bg-blue-600 text-white py-3 rounded-xl font-black shadow-lg shadow-blue-200 active:translate-y-1 transition-all cursor-pointer"
                            >
                                {t.activateSync}
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex items-center gap-4 bg-green-50 p-4 rounded-2xl border-2 border-green-100">
                                <div className="bg-green-500 p-3 rounded-full text-white">
                                    <CheckCircle2 size={24} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black text-green-600 uppercase tracking-widest">{t.syncActive}</p>
                                    <p className="font-bold text-gray-800 truncate">{fbUser.email}</p>
                                </div>
                            </div>
                            
                            <button 
                                onClick={migrateToCloud}
                                disabled={isSyncing}
                                className="w-full bg-white border-2 border-blue-200 text-blue-600 py-4 rounded-xl font-black flex items-center justify-center gap-2 hover:bg-blue-50 transition-all disabled:opacity-50 cursor-pointer"
                            >
                                {isSyncing ? <RefreshCw size={18} className="animate-spin" /> : <Upload size={18} />}
                                {t.syncNow}
                            </button>
                            
                            <button 
                                onClick={handleLogoutCloud}
                                className="w-full text-red-500 text-[10px] font-black uppercase tracking-widest py-2 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                            >
                                {t.logoutAdmin}
                            </button>
                            
                            <p className="text-[10px] text-gray-400 font-bold italic">
                                {t.googleLinkNote}
                            </p>
                        </div>
                    )}
                  </div>

                  <div className="bg-white p-6 rounded-3xl border-2 border-gray-100 shadow-sm text-left">
                    <h3 className="text-xl font-black text-gray-800 uppercase italic tracking-tighter mb-4 flex items-center gap-2">
                       <DollarSign size={20} className="text-green-500" /> {t.exchangeRateTitle}
                    </h3>
                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">{t.usdBuyPrice}</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 font-black text-gray-400">$</span>
                          <input 
                            type="number"
                            value={usdRate}
                            onChange={(e) => setUsdRate(parseFloat(e.target.value) || 0)}
                            className="w-full pl-8 bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-black text-xl text-gray-800 outline-none focus:border-green-500 transition-all"
                          />
                        </div>
                      </div>
                      <div className="bg-green-100 p-4 rounded-2xl text-green-700 flex flex-col items-center justify-center min-w-[100px]">
                         <span className="text-[10px] font-black uppercase text-green-600">{t.currentRate}</span>
                         <span className="text-xl font-black">{usdRate.toFixed(2)}</span>
                      </div>
                    </div>
                    <p className="text-[9px] font-bold text-gray-400 mt-3 italic">
                      {t.exchangeRateNote}
                    </p>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border-2 border-gray-100 shadow-sm text-left">
                    <h3 className="text-xl font-black text-gray-800 uppercase italic tracking-tighter mb-4 flex items-center gap-2">
                       <Printer size={20} className="text-blue-500" /> {t.ticketConfigTitle}
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">{t.businessName}</label>
                        <input 
                          type="text"
                          value={ticketConfig.storeName || ''}
                          onChange={(e) => setTicketConfig({...ticketConfig, storeName: e.target.value})}
                          className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-blue-500 transition-all text-sm"
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">{t.address}</label>
                          <input 
                            type="text"
                            value={ticketConfig.address || ''}
                            onChange={(e) => setTicketConfig({...ticketConfig, address: e.target.value})}
                            className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-blue-500 transition-all text-sm"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">{t.phone}</label>
                          <input 
                            type="text"
                            value={ticketConfig.phone || ''}
                            onChange={(e) => setTicketConfig({...ticketConfig, phone: e.target.value})}
                            className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-blue-500 transition-all text-sm"
                          />
                        </div>
                      </div>

                      <div className="bg-blue-50/60 border-2 border-blue-100 rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-[10px] font-black text-blue-700 uppercase tracking-widest">
                            {currentLanguage === 'en'
                              ? 'Tax & Fiscal ID (By Country)'
                              : currentLanguage === 'fr'
                                ? 'Taxe et ID Fiscal (Par Pays)'
                                : currentLanguage === 'pt'
                                  ? 'Imposto e ID Fiscal (Por País)'
                                  : 'Impuesto e ID Fiscal (Según tu País)'}
                          </p>
                          <span className="text-[10px] font-black text-blue-600 bg-white px-2 py-0.5 rounded-lg border border-blue-200">
                            {taxName} ({taxRate}%)
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="text-[9px] font-black text-gray-500 uppercase tracking-wider block mb-1">
                              {currentLanguage === 'en' ? 'Tax Name' : currentLanguage === 'fr' ? 'Nom Taxe' : currentLanguage === 'pt' ? 'Nome Imposto' : 'Nombre'}
                            </label>
                            <input
                              type="text"
                              value={ticketConfig.taxName ?? 'ITBIS'}
                              onChange={(e) => setTicketConfig({ ...ticketConfig, taxName: e.target.value })}
                              placeholder="IVA, ITBIS, VAT..."
                              className="w-full bg-white border-2 border-blue-100 rounded-xl p-2.5 font-bold text-gray-800 outline-none focus:border-blue-500 transition-all text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[9px] font-black text-gray-500 uppercase tracking-wider block mb-1">
                              {currentLanguage === 'en' ? 'Rate (%)' : currentLanguage === 'fr' ? 'Taux (%)' : currentLanguage === 'pt' ? 'Taxa (%)' : 'Tasa (%)'}
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              value={ticketConfig.taxRate ?? 18}
                              onChange={(e) => setTicketConfig({ ...ticketConfig, taxRate: e.target.value === '' ? 0 : Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)) })}
                              className="w-full bg-white border-2 border-blue-100 rounded-xl p-2.5 font-bold text-gray-800 outline-none focus:border-blue-500 transition-all text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[9px] font-black text-gray-500 uppercase tracking-wider block mb-1">
                              {currentLanguage === 'en' ? 'ID Label' : currentLanguage === 'fr' ? 'Libellé ID' : currentLanguage === 'pt' ? 'Etiqueta ID' : 'Etiqueta ID'}
                            </label>
                            <input
                              type="text"
                              value={ticketConfig.taxIdLabel ?? 'RNC'}
                              onChange={(e) => setTicketConfig({ ...ticketConfig, taxIdLabel: e.target.value })}
                              placeholder="RNC, RFC, NIF..."
                              className="w-full bg-white border-2 border-blue-100 rounded-xl p-2.5 font-bold text-gray-800 outline-none focus:border-blue-500 transition-all text-xs"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">{taxIdLabel} (Opcional)</label>
                          <input 
                            type="text"
                            value={ticketConfig.rnc || ''}
                            onChange={(e) => setTicketConfig({...ticketConfig, rnc: e.target.value})}
                            className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-blue-500 transition-all text-sm"
                          />
                        </div>
                        <div>
                           <div className="flex items-center justify-between mb-1">
                             <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">{t.logoLabel}</label>
                             {ticketConfig.logo && (
                               <button 
                                 type="button"
                                 onClick={(e) => {
                                   e.stopPropagation();
                                   setTicketConfig(prev => ({ ...prev, logo: '' }));
                                   const input = document.getElementById('ticket-logo-input') as HTMLInputElement;
                                   if (input) input.value = '';
                                   showMessage('Logo eliminado', 'info');
                                 }}
                                 title={t.deleteLogo}
                                 className="text-[9px] font-black text-red-500 hover:text-red-700 flex items-center gap-1 uppercase tracking-wider bg-red-50 hover:bg-red-100 px-2 py-0.5 rounded-lg border border-red-200 transition-all cursor-pointer"
                               >
                                 <Trash2 size={11} /> {t.deleteLogo}
                               </button>
                             )}
                           </div>
                           <div 
                             onClick={() => document.getElementById('ticket-logo-input')?.click()}
                             className="w-full bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-2 flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-all relative"
                           >
                              {ticketConfig.logo ? (
                                <div className="relative group w-full flex items-center justify-center">
                                  <img src={ticketConfig.logo} alt="Logo Preview" className="h-10 object-contain" referrerPolicy="no-referrer" />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-opacity rounded">
                                    <span className="text-[9px] font-black text-white uppercase flex items-center gap-1 bg-black/60 px-2 py-1 rounded">
                                      <Camera size={12} className="text-white" /> {t.change}
                                    </span>
                                    <button 
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setTicketConfig(prev => ({ ...prev, logo: '' }));
                                        const input = document.getElementById('ticket-logo-input') as HTMLInputElement;
                                        if (input) input.value = '';
                                        showMessage('Logo eliminado', 'info');
                                      }}
                                      title={t.deleteLogo}
                                      className="bg-red-600 hover:bg-red-700 text-white p-1 rounded-md shadow transition-transform active:scale-90"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex flex-col items-center text-gray-400">
                                  <Upload size={16} />
                                  <span className="text-[8px] font-black uppercase">{t.uploadLogo}</span>
                                </div>
                              )}
                              <input 
                                id="ticket-logo-input"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleLogoUpload}
                              />
                           </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">{t.logoUrlAlt}</label>
                          {ticketConfig.logo && (
                            <button
                              type="button"
                              onClick={() => {
                                setTicketConfig(prev => ({ ...prev, logo: '' }));
                                const input = document.getElementById('ticket-logo-input') as HTMLInputElement;
                                if (input) input.value = '';
                                showMessage('Logo eliminado', 'info');
                              }}
                              className="text-[9px] font-black text-red-500 hover:underline uppercase cursor-pointer"
                            >
                              {t.clearUrl}
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <input 
                            type="text"
                            value={ticketConfig.logo || ''}
                            onChange={(e) => setTicketConfig({...ticketConfig, logo: e.target.value})}
                            placeholder="https://su-logo.png o base64"
                            className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 pr-10 font-bold text-gray-800 outline-none focus:border-blue-500 transition-all text-xs"
                          />
                          {ticketConfig.logo && (
                            <button
                              type="button"
                              onClick={() => {
                                setTicketConfig(prev => ({ ...prev, logo: '' }));
                                const input = document.getElementById('ticket-logo-input') as HTMLInputElement;
                                if (input) input.value = '';
                              }}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 p-1 cursor-pointer transition-colors"
                              title={t.deleteLogo}
                            >
                              <X size={16} />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex-1">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">{t.ticketFarewellMessage}</label>
                          <input 
                            type="text"
                            value={ticketConfig.message || ''}
                            onChange={(e) => setTicketConfig({...ticketConfig, message: e.target.value})}
                            className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-blue-500 transition-all text-sm"
                          />
                        </div>
                        <div className="w-full">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">{t.printSize}</label>
                          <select 
                            value={ticketConfig.printSize || '80mm'}
                            onChange={(e) => setTicketConfig({...ticketConfig, printSize: e.target.value})}
                            className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-blue-500 transition-all text-sm"
                          >
                            <option value="58mm">{t.printSize58}</option>
                            <option value="80mm">{t.printSize80}</option>
                            <option value="office">{t.printSizeOffice}</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                        <div>
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2 flex items-center gap-2">
                            <Type size={14} className="text-blue-500" /> {t.ticketFontSize}
                          </label>
                          <div className="flex gap-2">
                            {[
                              { id: 'sm', label: t.fontSizeSmall, icon: 'T', sizeClass: 'text-[10px]' },
                              { id: 'base', label: t.fontSizeNormal, icon: 'T', sizeClass: 'text-sm' },
                              { id: 'lg', label: t.fontSizeLarge, icon: 'T', sizeClass: 'text-lg' }
                            ].map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => setTicketConfig({...ticketConfig, fontSize: s.id})}
                                className={`flex-1 flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all ${
                                  ticketConfig.fontSize === s.id 
                                  ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-md translate-y-[-2px]' 
                                  : 'bg-white border-gray-100 text-gray-400 hover:border-blue-200 shadow-sm'
                                }`}
                              >
                                <span className={`${s.sizeClass} font-black mb-1`}>T</span>
                                <span className="text-[9px] font-bold uppercase tracking-widest">{s.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-gray-100">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3">{t.ticketFontFamily}</label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {AVAILABLE_FONTS.map((font) => (
                            <button
                              key={font.value}
                              onClick={() => setTicketConfig({...ticketConfig, fontFamily: font.value})}
                              className={`p-3 rounded-2xl border-2 transition-all flex items-center gap-3 ${
                                ticketConfig.fontFamily === font.value 
                                ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm' 
                                : 'border-gray-100 bg-gray-50 text-gray-500 hover:border-blue-200'
                              }`}
                              style={{ fontFamily: font.value }}
                            >
                              <div className={`p-2 rounded-lg ${ticketConfig.fontFamily === font.value ? 'bg-blue-200 text-blue-700' : 'bg-gray-200 text-gray-400'}`}>
                                <Type size={14} />
                              </div>
                              <span className="text-[10px] font-black uppercase tracking-tighter truncate">{font.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-2 border-t border-gray-100">
                        <div className="flex items-center gap-2">
                          <input 
                            type="checkbox"
                            id="is-bold"
                            checked={ticketConfig.isBold}
                            onChange={(e) => setTicketConfig({...ticketConfig, isBold: e.target.checked})}
                            className="w-4 h-4 rounded-md border-2 border-blue-400 text-blue-500"
                          />
                          <label htmlFor="is-bold" className="text-[10px] font-black uppercase text-gray-600 cursor-pointer flex items-center gap-1">
                            <Bold size={12} className="text-blue-500" /> {t.boldText}
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <input 
                            type="checkbox"
                            id="show-logo"
                            checked={ticketConfig.showLogo}
                            onChange={(e) => setTicketConfig({...ticketConfig, showLogo: e.target.checked})}
                            className="w-4 h-4 rounded-md border-2 border-blue-400 text-blue-500"
                          />
                          <label htmlFor="show-logo" className="text-[10px] font-black uppercase text-gray-600 cursor-pointer">{t.showLogoOnTicket}</label>
                        </div>
                        <div className="flex items-center gap-2">
                          <input 
                            type="checkbox"
                            id="open-drawer"
                            checked={ticketConfig.openDrawerOnPrint}
                            onChange={(e) => setTicketConfig({...ticketConfig, openDrawerOnPrint: e.target.checked})}
                            className="w-4 h-4 rounded-md border-2 border-green-400 text-green-500"
                          />
                          <label htmlFor="open-drawer" className="text-[10px] font-black uppercase text-gray-600 cursor-pointer">{t.openDrawerOnPrint}</label>
                        </div>
                        <p className="text-[8px] text-gray-400 italic">
                          {t.thermalPrinterNote}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border-2 border-gray-100 shadow-sm text-left">
                    <h3 className="text-xl font-black text-gray-800 uppercase italic tracking-tighter mb-4 flex items-center gap-2">
                       <Monitor size={20} className="text-orange-500" /> {t.externalDevices}
                    </h3>
                    <p className="text-[10px] font-bold text-gray-400 mb-6 italic">
                      {t.externalDevicesDesc}
                    </p>
                    <div className="grid grid-cols-1 gap-4">
                      <button 
                        onClick={handleConnectScale}
                        className={`flex items-center justify-between p-6 border-2 rounded-2xl transition-all group ${
                          isScaleConnected 
                          ? 'bg-green-50 border-green-200 text-green-700' 
                          : 'bg-orange-50 border-orange-100 text-orange-700 hover:bg-orange-100'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`p-3 rounded-xl ${isScaleConnected ? 'bg-green-200' : 'bg-orange-200'}`}>
                            <Scale size={24} />
                          </div>
                          <div className="text-left">
                            <span className="text-xs font-black uppercase tracking-widest block">{t.autoScale}</span>
                            <span className="text-[10px] font-bold opacity-60">
                              {isScaleConnected ? t.deviceConnected : t.deviceNotConnected}
                            </span>
                          </div>
                        </div>
                        {isScaleConnected ? <CheckCircle2 size={24} /> : <ArrowRightLeft size={24} className="opacity-30 group-hover:opacity-100" />}
                      </button>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border-2 border-gray-100 shadow-sm text-left">
                    <h3 className="text-xl font-black text-gray-800 uppercase italic tracking-tighter mb-4 flex items-center gap-2">
                       <Ticket size={20} className="text-blue-500" /> {t.turnManagement}
                    </h3>
                    <p className="text-[10px] font-bold text-gray-400 mb-6 italic">
                      {t.turnManagementDesc}
                    </p>
                    <div className="flex items-center justify-between p-6 bg-blue-50 border-2 border-blue-100 rounded-2xl">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-200 rounded-xl">
                          <Clock size={24} className="text-blue-700" />
                        </div>
                        <div className="text-left">
                          <span className="text-xs font-black uppercase tracking-widest block">{t.nextTurn} #{nextTurnNumber}</span>
                          <span className="text-[10px] font-bold opacity-60">
                            {t.currentTurnValue}
                          </span>
                        </div>
                      </div>
                      <button 
                        onClick={handleResetTurnCounter}
                        className="bg-blue-600 text-white px-4 py-2 rounded-xl font-black text-[10px] uppercase shadow-md hover:bg-blue-700 transition-all active:scale-95 cursor-pointer"
                      >
                        {t.resetTo1}
                      </button>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border-2 border-gray-100 shadow-sm text-left">
                    <h3 className="text-xl font-black text-gray-800 uppercase italic tracking-tighter mb-4 flex items-center gap-2">
                       <Archive size={20} className="text-purple-500" /> {t.securityAndLocalData}
                    </h3>
                    <p className="text-[10px] font-bold text-gray-400 mb-6 italic">
                      {t.securityDesc}
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <button 
                        onClick={() => {
                          handleExportBackup();
                          handleAutoBackup();
                        }}
                        className="flex flex-col items-center justify-center gap-2 p-6 bg-purple-50 border-2 border-purple-100 rounded-2xl hover:bg-purple-100 transition-all group cursor-pointer"
                      >
                        <Download size={32} className="text-purple-600 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-black uppercase text-purple-700 tracking-widest text-center">{t.exportData}</span>
                      </button>
                      <label className="flex flex-col items-center justify-center gap-2 p-6 bg-cyan-50 border-2 border-cyan-100 rounded-2xl hover:bg-cyan-100 transition-all group cursor-pointer">
                        <Upload size={32} className="text-cyan-600 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-black uppercase text-cyan-700 tracking-widest text-center">{t.importData}</span>
                        <input 
                          type="file"
                          accept=".json"
                          className="hidden"
                          onChange={handleImportBackup}
                        />
                      </label>
                    </div>

                    <div className="mt-6 flex flex-col gap-4 border-t border-purple-100 pt-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <input 
                            type="checkbox"
                            id="auto-backup"
                            checked={backupConfig.autoBackup}
                            onChange={(e) => setBackupConfig({...backupConfig, autoBackup: e.target.checked})}
                            className="w-4 h-4 rounded-md border-2 border-purple-400 text-purple-500"
                          />
                          <label htmlFor="auto-backup" className="text-[10px] font-black uppercase text-gray-600 cursor-pointer">{t.enableAutoBackup}</label>
                        </div>
                      </div>

                      {backupConfig.autoBackup && (
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-black uppercase text-gray-400">{t.backupInterval}</label>
                          <select 
                            value={backupConfig.backupInterval}
                            onChange={(e) => setBackupConfig({...backupConfig, backupInterval: parseInt(e.target.value)})}
                            className="bg-gray-50 border-2 border-gray-100 rounded-lg p-1 font-bold text-xs outline-none"
                          >
                            <option value="5">{t.min5}</option>
                            <option value="15">{t.min15}</option>
                            <option value="30">{t.min30}</option>
                            <option value="60">{t.hour1}</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>

                  {(currentUser?.role === 'admin' || currentUser?.permissions.canManageUsers) && !isDemoMode && (
                    <div className="bg-white p-6 rounded-3xl border-2 border-gray-100 shadow-sm text-left">
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <h3 className="text-xl font-black text-gray-800 uppercase italic tracking-tighter flex items-center gap-2">
                          <Shield size={20} className={isTrialAccount ? 'text-gray-400' : 'text-red-500'} /> {t.accessControlUsers}
                        </h3>
                        {isTrialAccount && (
                          <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-800 border border-yellow-300 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider shrink-0">
                            <Lock size={11} />
                            {currentLanguage === 'en' ? 'Active Plan' : currentLanguage === 'fr' ? 'Plan Actif' : currentLanguage === 'pt' ? 'Plano Ativo' : 'Plan Activo'}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] font-bold text-gray-400 mb-6 italic">
                        {isTrialAccount
                          ? (currentLanguage === 'en'
                              ? 'Cashier accounts, PINs and permissions are unlocked when you activate your monthly plan.'
                              : currentLanguage === 'fr'
                                ? 'La gestion des caissiers, codes PIN et permissions se débloque avec votre forfait actif.'
                                : currentLanguage === 'pt'
                                  ? 'O gerenciamento de caixas, senhas e permissões é liberado ao ativar seu plano mensal.'
                                  : 'La gestión de cajeros, contraseñas y permisos se desbloquea al activar tu plan mensual.')
                          : t.accessControlDesc}
                      </p>
                      {isTrialAccount ? (
                        <div className="space-y-3">
                          <div className="w-full flex items-center justify-between p-5 bg-gray-100 border-2 border-gray-200 rounded-2xl text-gray-400 cursor-not-allowed">
                            <div className="flex items-center gap-4">
                              <div className="p-3 bg-gray-200 rounded-xl">
                                <Lock size={22} />
                              </div>
                              <div className="text-left">
                                <span className="text-xs font-black uppercase tracking-widest block">{t.openUsersPanel}</span>
                                <span className="text-[10px] font-bold">
                                  {currentLanguage === 'en'
                                    ? 'Locked during 7-day free trial'
                                    : currentLanguage === 'fr'
                                      ? 'Verrouillé pendant l’essai de 7 jours'
                                      : currentLanguage === 'pt'
                                        ? 'Bloqueado durante o teste de 7 dias'
                                        : 'Bloqueado durante la prueba de 7 días'}
                                </span>
                              </div>
                            </div>
                          </div>
                          <a
                            href={`https://wa.me/18298925070?text=${encodeURIComponent(
                              currentLanguage === 'en'
                                ? `Hello, I want to activate my monthly plan to unlock Users & Permissions. Account ID: ${fbUser?.uid || 'N/A'} | Email: ${fbUser?.email || 'N/A'}`
                                : currentLanguage === 'fr'
                                  ? `Bonjour, je souhaite activer mon forfait mensuel pour débloquer Utilisateurs et Permissions. ID : ${fbUser?.uid || 'N/A'} | E-mail : ${fbUser?.email || 'N/A'}`
                                  : currentLanguage === 'pt'
                                    ? `Olá, quero ativar meu plano mensal para liberar Usuários e Permissões. ID: ${fbUser?.uid || 'N/A'} | E-mail: ${fbUser?.email || 'N/A'}`
                                    : `Hola, quiero activar mi plan mensual para desbloquear el Panel de Usuarios y Permisos. ID: ${fbUser?.uid || 'N/A'} | Correo: ${fbUser?.email || 'N/A'}`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-green-500 hover:bg-green-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-md active:translate-y-0.5 transition-all"
                          >
                            {currentLanguage === 'en'
                              ? 'Activate Plan via WhatsApp'
                              : currentLanguage === 'fr'
                                ? 'Activer le forfait sur WhatsApp'
                                : currentLanguage === 'pt'
                                  ? 'Ativar plano pelo WhatsApp'
                                  : 'Activar Plan por WhatsApp'}
                          </a>
                        </div>
                      ) : (
                        <button 
                          onClick={() => setCurrentView('usuarios')}
                          className="w-full flex items-center justify-between p-6 bg-red-50 border-2 border-red-100 rounded-2xl hover:bg-red-100 transition-all group text-red-700 cursor-pointer"
                        >
                          <div className="flex items-center gap-4">
                            <div className="p-3 bg-red-200 rounded-xl">
                              <Users size={24} />
                            </div>
                            <div className="text-left">
                              <span className="text-xs font-black uppercase tracking-widest block">{t.openUsersPanel}</span>
                              <span className="text-[10px] font-bold opacity-60">
                                {t.manageUsersSub}
                              </span>
                            </div>
                          </div>
                          <ArrowRight size={24} className="opacity-30 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                        </button>
                      )}
                    </div>
                  )}

                  {(currentUser?.role === 'admin' || currentUser?.permissions.canManageSalidas) && (
                    <div className="bg-white p-6 rounded-3xl border-2 border-gray-100 shadow-sm text-left">
                      <h3 className="text-xl font-black text-gray-800 uppercase italic tracking-tighter mb-4 flex items-center gap-2">
                        <ArrowUpCircle size={20} className="text-blue-500" /> {t.cashOutflow}
                      </h3>
                      <p className="text-[10px] font-bold text-gray-400 mb-6 italic">
                        {t.cashOutflowDesc}
                      </p>
                      <button 
                        onClick={() => setCurrentView('salidas')}
                        className="w-full flex items-center justify-between p-6 bg-blue-50 border-2 border-blue-100 rounded-2xl hover:bg-blue-100 transition-all group text-blue-700 cursor-pointer"
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-blue-200 rounded-xl">
                            <ArrowUpCircle size={24} />
                          </div>
                          <div className="text-left">
                            <span className="text-xs font-black uppercase tracking-widest block">{t.manageOutflows}</span>
                            <span className="text-[10px] font-bold opacity-60">
                              {t.cashFlowSub}
                            </span>
                          </div>
                        </div>
                        <ArrowRight size={24} className="opacity-30 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                      </button>
                    </div>
                  )}

                  <button 
                    onClick={() => {
                      setConfirmDialog({
                        text: '¿Estás seguro de que deseas borrar todos los datos locales? Esta acción no se puede deshacer.',
                        onConfirm: () => {
                          localStorage.clear();
                          window.location.reload();
                        }
                      });
                    }}
                    className="w-full bg-red-600 text-white px-8 py-4 rounded-2xl font-black hover:bg-red-700 transition-all shadow-lg flex items-center justify-center gap-3 cursor-pointer"
                  >
                    <Trash2 size={24} /> {t.deleteAllDataReset}
                  </button>
                </div>
              )}
              <button 
                onClick={() => setCurrentView('ventas')}
                className="mt-12 bg-green-500 text-white px-10 py-4 rounded-2xl font-black text-xl shadow-[0_8px_0_0_rgba(21,128,61,1)] active:translate-y-1 active:shadow-none transition-all cursor-pointer"
              >
                {t.backToSalesBtn}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Modal de Edición de Venta (Global) */}
      <AnimatePresence>
        {editingSale && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-[3rem] w-full max-w-2xl shadow-2xl border-4 border-yellow-400 overflow-hidden"
            >
              <div className="bg-gradient-to-r from-yellow-500 to-orange-500 p-6 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <Edit2 size={24} />
                  <h3 className="text-2xl font-black uppercase italic tracking-tighter">Editar Venta #{editingSale.id.toString().slice(-6)}</h3>
                </div>
                <button onClick={() => setEditingSale(null)} className="hover:rotate-90 transition-transform">
                  <X size={28} />
                </button>
              </div>

              <div className="p-8 space-y-8">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <label className="font-black text-gray-700 uppercase text-xs tracking-widest block">Método de Pago</label>
                    <div className="grid grid-cols-1 gap-2">
                      {['efectivo', 'tarjeta', 'transferencia', 'credito'].map((method) => (
                        <button 
                          key={method}
                          onClick={() => setSaleEditForm({...saleEditForm, paymentMethod: method})}
                          className={`p-3 rounded-xl border-2 font-black uppercase text-xs transition-all flex items-center justify-between ${
                            saleEditForm.paymentMethod === method 
                            ? 'border-yellow-500 bg-yellow-50 text-yellow-700' 
                            : 'border-gray-100 text-gray-400 hover:border-gray-200'
                          }`}
                        >
                          {method}
                          {saleEditForm.paymentMethod === method && <CheckCircle2 size={16} />}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <label className="font-black text-gray-700 uppercase text-xs tracking-widest block">Notas / Observaciones</label>
                    <textarea 
                      value={saleEditForm.notes || ''}
                      onChange={(e) => setSaleEditForm({...saleEditForm, notes: e.target.value})}
                      className="w-full h-full min-h-[160px] bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 font-bold text-gray-700 outline-none focus:border-yellow-400 transition-colors resize-none"
                      placeholder="Agrega notas internas sobre esta venta..."
                    />
                  </div>
                </div>

                {editingSale.auditLog && editingSale.auditLog.length > 0 && (
                  <div className="bg-gray-50 rounded-2xl p-4 border-2 border-gray-100">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3 flex items-center gap-2">
                      <History size={12} /> Historial de Auditoría
                    </h4>
                    <div className="space-y-2 max-h-[100px] overflow-y-auto pr-2 custom-scrollbar">
                      {editingSale.auditLog.map((log: any, idx: number) => (
                        <div key={idx} className="text-[10px] text-gray-500 flex justify-between items-start border-l-2 border-yellow-200 pl-2">
                          <span>{log.change}</span>
                          <span className="font-mono text-gray-300 shrink-0 ml-4">{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-4">
                  <button 
                    onClick={() => setEditingSale(null)}
                    className="flex-1 bg-gray-100 text-gray-400 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-gray-200 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={() => {
                      const timestamp = new Date().toISOString();
                      const logs = editingSale.auditLog || [];
                      const changes = [];
                      
                      const oldMethod = editingSale.paymentMethod || editingSale.method;
                      if (oldMethod !== saleEditForm.paymentMethod) {
                        changes.push(`Método: ${oldMethod} -> ${saleEditForm.paymentMethod}`);
                      }
                      if (editingSale.notes !== saleEditForm.notes) {
                        changes.push(`Nota modificada`);
                      }

                      if (changes.length === 0) {
                        setEditingSale(null);
                        return;
                      }

                      const updatedSale = {
                        ...editingSale,
                        paymentMethod: saleEditForm.paymentMethod,
                        method: saleEditForm.paymentMethod, // Ensure sync
                        notes: saleEditForm.notes,
                        auditLog: [
                          ...logs,
                          {
                            timestamp,
                            change: changes.join(' | '),
                            user: 'Admin'
                          }
                        ]
                      };

                      setSalesHistory(prev => prev.map(s => s.id === editingSale.id ? updatedSale : s));
                      setEditingSale(null);
                      showMessage('Venta actualizada con éxito', 'success');
                    }}
                    className="flex-[2] bg-yellow-500 text-white py-4 rounded-2xl font-black text-xl shadow-[0_8px_0_0_rgba(202,138,4,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
                  >
                    <Save size={20} /> GUARDAR CAMBIOS
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de Gestión de Usuarios */}
      <AnimatePresence>
        {showUserDialog && (
          <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-blue-950/80 backdrop-blur-sm"
              onClick={() => setShowUserDialog(false)}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[3rem] border-4 border-red-500 w-full max-w-2xl relative z-10 shadow-2xl overflow-hidden"
            >
              <div className="bg-red-600 p-6 flex justify-between items-center text-white">
                <div className="flex items-center gap-3">
                  <Shield size={24} />
                  <h3 className="text-2xl font-black uppercase italic tracking-tighter">
                    {userMode === 'nuevo' ? 'Crear Nuevo Usuario' : `Editar Usuario: ${userForm.name}`}
                  </h3>
                </div>
                <button onClick={() => setShowUserDialog(false)}>
                  <X size={28} />
                </button>
              </div>

              <div className="p-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
                <div className="grid grid-cols-2 gap-6 mb-8">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block">Nombre Completo</label>
                    <input 
                      type="text" 
                      value={userForm.name}
                      onChange={(e) => setUserForm({...userForm, name: e.target.value})}
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-red-500 transition-all uppercase"
                      placeholder="Ej: Juan Perez"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block">Nombre de Usuario (Login)</label>
                    <input 
                      type="text" 
                      value={userForm.username}
                      onChange={(e) => setUserForm({...userForm, username: e.target.value.toLowerCase().replace(/\s/g, '')})}
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-red-500 transition-all"
                      placeholder="ej: juanp"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block">PIN de Seguridad (4+ dígitos)</label>
                    <input 
                      type="password" 
                      value={userForm.pin}
                      onChange={(e) => setUserForm({...userForm, pin: e.target.value})}
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-black text-xl text-red-700 outline-none focus:border-red-500 transition-all tracking-[0.5em]"
                      placeholder="****"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block">Rol del Sistema</label>
                    <select 
                      value={userForm.role}
                      onChange={(e) => {
                        const role = e.target.value as any;
                        if (role === 'admin') {
                          const allOn = Object.keys(userForm.permissions).reduce((acc, k) => ({ ...acc, [k]: true }), {});
                          setUserForm({...userForm, role, permissions: allOn as any});
                        } else {
                          setUserForm({...userForm, role});
                        }
                      }}
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-red-500 transition-all"
                    >
                      <option value="cajero">Cajero (Limitado)</option>
                      <option value="admin">Administrador (Total)</option>
                    </select>
                  </div>
                </div>

                <div className="border-t-2 border-gray-100 pt-6">
                  <h4 className="text-sm font-black text-gray-800 uppercase italic tracking-tighter mb-4 flex items-center gap-2">
                    <Lock size={16} className="text-red-500" /> Permisos Específicos
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: 'canViewSales', label: 'Ver Historial de Ventas' },
                      { key: 'canDeleteSales', label: 'Eliminar/Anular Ventas' },
                      { key: 'canManageProducts', label: 'Gestionar Productos' },
                      { key: 'canManageInventory', label: 'Ajustar Inventario' },
                      { key: 'canManageCustomers', label: 'Gestionar Clientes' },
                      { key: 'canViewFinances', label: 'Ver Módulo de Finanzas' },
                      { key: 'canManageSalidas', label: 'Registrar Gastos/Salidas' },
                      { key: 'canManageSettings', label: 'Modificar Configuración' },
                      { key: 'canPerformCorte', label: 'Realizar Corte de Caja' },
                      { key: 'canManageUsers', label: 'Gestionar Otros Usuarios' },
                      { key: 'canEditPrices', label: 'Editar Precios en Carrito' },
                    ].map((perm) => (
                      <label 
                        key={perm.key}
                        className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all cursor-pointer ${
                          (userForm.role === 'admin' || (userForm.permissions as any)[perm.key])
                          ? 'border-green-400 bg-green-50 text-green-700'
                          : 'border-gray-100 text-gray-400 shadow-inner'
                        } ${userForm.role === 'admin' ? 'opacity-50 pointer-events-none' : ''}`}
                      >
                        <span className="text-[11px] font-black uppercase tracking-tight">{perm.label}</span>
                        <input 
                          type="checkbox"
                          checked={userForm.role === 'admin' || (userForm.permissions as any)[perm.key]}
                          onChange={(e) => {
                            const newPerms = { ...userForm.permissions, [perm.key]: e.target.checked };
                            setUserForm({ ...userForm, permissions: newPerms });
                          }}
                          className="w-4 h-4 rounded text-green-600 focus:ring-green-500"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div className="mt-8 flex items-center gap-2 bg-gray-50 p-4 rounded-2xl border-2 border-gray-100">
                   <input 
                     type="checkbox" 
                     id="user-active"
                     checked={userForm.active}
                     onChange={(e) => setUserForm({...userForm, active: e.target.checked})}
                     className="w-5 h-5 rounded border-gray-300 text-red-600"
                   />
                   <label htmlFor="user-active" className="text-xs font-black uppercase text-gray-700 cursor-pointer italic">Cuenta de usuario habilitada para el ingreso</label>
                </div>
              </div>

              <div className="p-8 bg-gray-50 flex gap-4">
                <button 
                  onClick={() => setShowUserDialog(false)}
                  className="flex-1 py-4 bg-white border-2 border-gray-200 rounded-2xl font-black text-gray-400 uppercase tracking-widest hover:bg-gray-100 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={saveUser}
                  className="flex-[2] py-4 bg-red-600 text-white rounded-2xl font-black text-xl shadow-[0_8px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  <Save size={24} /> {userMode === 'nuevo' ? 'CREAR USUARIO' : 'GUARDAR CAMBIOS'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal de Gestión de Personal */}
      <AnimatePresence>
        {showEmployeeDialog && (
          <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-blue-950/80 backdrop-blur-sm"
              onClick={() => setShowEmployeeDialog(false)}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[3rem] border-4 border-yellow-400 w-full max-w-2xl relative z-10 shadow-2xl overflow-hidden"
            >
              <div className="bg-gradient-to-r from-yellow-500 to-orange-500 p-6 flex justify-between items-center text-white">
                <div className="flex items-center gap-3">
                  <Briefcase size={24} />
                  <h3 className="text-2xl font-black uppercase italic tracking-tighter">
                    {employeeMode === 'nuevo' ? 'Registrar Nuevo Empleado' : `Editar Empleado: ${employeeForm.name}`}
                  </h3>
                </div>
                <button onClick={() => setShowEmployeeDialog(false)}>
                  <X size={28} />
                </button>
              </div>

              <div className="p-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block font-bold">Nombre Completo</label>
                    <input 
                      type="text" 
                      value={employeeForm.name}
                      onChange={(e) => setEmployeeForm({...employeeForm, name: e.target.value})}
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-yellow-500 transition-all uppercase"
                      placeholder="Juan Pérez"
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block font-bold">Número de Teléfono</label>
                    <input 
                      type="text" 
                      value={employeeForm.phone}
                      onChange={(e) => setEmployeeForm({...employeeForm, phone: e.target.value})}
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-yellow-500 transition-all"
                      placeholder="809-555-1234"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block font-bold">Dirección de Habitación</label>
                    <input 
                      type="text" 
                      value={employeeForm.address}
                      onChange={(e) => setEmployeeForm({...employeeForm, address: e.target.value})}
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-yellow-500 transition-all uppercase"
                      placeholder="Calle Duarte #45, Santo Domingo"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block font-bold">Área de Trabajo</label>
                    <select 
                      value={employeeForm.area}
                      onChange={(e) => setEmployeeForm({...employeeForm, area: e.target.value})}
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 font-bold text-gray-800 outline-none focus:border-yellow-500 transition-all"
                    >
                      {employeeAreas.map((area) => (
                        <option key={area} value={area}>{area}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block font-bold">Foto (Subir Archivo o pegue URL)</label>
                    <div className="flex gap-2">
                      <label className="cursor-pointer bg-gray-100 border-2 border-gray-200 text-gray-600 hover:bg-gray-205 hover:bg-gray-200 transition-all px-4 py-3 rounded-xl font-bold text-xs uppercase flex items-center justify-center gap-1">
                        <Upload size={14} />
                        <span>Subir</span>
                        <input 
                          type="file" 
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (loadEv) => {
                                const result = loadEv.target?.result as string;
                                setEmployeeForm({...employeeForm, photo: result});
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                      <input 
                        type="text" 
                        value={employeeForm.photo && !employeeForm.photo.startsWith('data:') ? employeeForm.photo : ''}
                        onChange={(e) => setEmployeeForm({...employeeForm, photo: e.target.value || null})}
                        placeholder="Pegar URL de foto..."
                        className="flex-1 bg-gray-50 border-2 border-gray-100 rounded-xl p-2 font-bold text-xs text-gray-800 outline-none focus:border-yellow-500 transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-2xl p-4 bg-gray-50 mb-4">
                  <span className="text-[9px] font-black uppercase text-gray-400 tracking-widest mb-2 font-bold">Vista Previa de la Foto</span>
                  {employeeForm.photo ? (
                    <div className="relative w-28 h-28 rounded-full border-4 border-yellow-400 overflow-hidden shadow-md">
                      <img src={employeeForm.photo} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      <button 
                        onClick={() => setEmployeeForm({...employeeForm, photo: null})}
                        className="absolute bottom-0 inset-x-0 bg-red-650 bg-red-600 hover:bg-red-700 text-white font-bold text-[9px] uppercase py-1"
                      >
                        Quitar
                      </button>
                    </div>
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-gray-200 border-2 border-gray-300 flex items-center justify-center text-gray-400">
                      <User size={40} />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 bg-gray-50 p-4 rounded-2xl border-2 border-gray-100">
                   <input 
                     type="checkbox" 
                     id="emp-active"
                     checked={employeeForm.active}
                     onChange={(e) => setEmployeeForm({...employeeForm, active: e.target.checked})}
                     className="w-5 h-5 rounded border-gray-300 text-yellow-600"
                   />
                   <label htmlFor="emp-active" className="text-xs font-black uppercase text-gray-700 cursor-pointer italic">Empleado activo actualmente en el listado</label>
                </div>
              </div>

              <div className="p-8 bg-gray-50 flex gap-4">
                <button 
                  onClick={() => setShowEmployeeDialog(false)}
                  className="flex-1 py-4 bg-white border-2 border-gray-200 rounded-2xl font-black text-gray-400 uppercase tracking-widest hover:bg-gray-100 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={saveEmployee}
                  className="flex-[2] py-4 bg-yellow-400 text-red-700 rounded-2xl font-black text-xl shadow-[0_8px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  <Save size={24} /> {employeeMode === 'nuevo' ? 'REGISTRAR EMPLEADO' : 'GUARDAR CAMBIOS'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. MODAL DE COBRO (ESTILO IMAGEN) */}
      <AnimatePresence>
        {isCheckoutOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row border-4 border-blue-600 relative"
            >
              {/* Área Principal */}
              <div className="flex-1 flex flex-col bg-gray-50 overflow-hidden md:h-full">
                {/* Header Azul */}
                <div className="bg-blue-600 p-3.5 flex justify-between items-center text-white font-black italic shrink-0">
                  <span className="text-xl tracking-wider">{t.checkoutHeader}</span>
                  <button onClick={() => setIsCheckoutOpen(false)} className="hover:bg-blue-700 p-1 rounded">
                    <X size={24} />
                  </button>
                </div>

                <div className="flex-1 flex flex-col overflow-hidden min-h-0">
                  {/* FORMULARIO DE COBRO */}
                  <div className="flex-1 p-6 lg:p-8 flex flex-col items-center justify-center text-center bg-white overflow-y-auto">
                  <h3 className="text-xl font-bold text-gray-500 mb-1">{t.totalToCharge}</h3>
                  <div className="text-6xl sm:text-7xl font-black text-blue-700 mb-8">
                    ${(Number(total) || 0).toFixed(2)}
                  </div>

                  {/* Métodos de Pago */}
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 w-full max-w-2xl mb-8">
                    {[
                      { id: 'efectivo', label: t.paymentMethodCash, icon: Banknote, color: 'bg-blue-500' },
                      { id: 'financiamiento', label: t.paymentMethodFinance, icon: CreditCard, color: 'bg-yellow-500' },
                      { id: 'transferencia', label: t.paymentMethodTransfer, icon: ArrowRightLeft, color: 'bg-purple-500' },
                      { id: 'dolares', label: t.paymentMethodUsd, icon: DollarSign, color: 'bg-green-500' },
                      { id: 'tarjeta', label: t.paymentMethodCard, icon: CreditCard, color: 'bg-cyan-500' },
                    ].map((method) => (
                      <button
                        key={method.id}
                        onClick={() => setPaymentMethod(method.id)}
                        className={`flex flex-col items-center gap-1.5 group transition-all ${paymentMethod === method.id ? 'scale-105' : 'opacity-60 hover:opacity-100'}`}
                      >
                        <div className={`p-3.5 rounded-xl shadow-md text-white transition-transform ${method.color} ${paymentMethod === method.id ? 'ring-4 ring-blue-200' : ''}`}>
                          <method.icon size={28} />
                        </div>
                        <span className={`text-[11px] font-black uppercase ${paymentMethod === method.id ? 'text-blue-700' : 'text-gray-500'}`}>
                          {method.label}
                        </span>
                        {paymentMethod === method.id && (
                          <motion.div layoutId="active-arrow" className="text-blue-600">
                            <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-current" />
                          </motion.div>
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Inputs de Pago */}
                  <div className="space-y-6 w-full max-w-md">
                    {paymentMethod === 'financiamiento' ? (
                      <div className="space-y-4">
                        <label className="text-2xl font-bold text-gray-700 block">{t.financingPlan}:</label>
                        <CustomerSearchSelect 
                          customers={customersList}
                          value={selectedCustomerId}
                          onChange={setSelectedCustomerId}
                          placeholder={t.selectCustomer}
                          colorScheme="yellow"
                          className="mb-4"
                        />

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-xs font-black uppercase text-gray-400">{t.downPayment}</label>
                            <input 
                              type="number"
                              value={financingForm.downPayment !== undefined ? financingForm.downPayment : ''}
                              onChange={(e) => setFinancingForm({...financingForm, downPayment: parseFloat(e.target.value) || 0})}
                              className="w-full bg-white border-2 border-gray-200 rounded-lg p-2 font-black text-gray-700"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-black uppercase text-gray-400">{t.installments}</label>
                            <input 
                              type="number"
                              value={financingForm.installments !== undefined ? financingForm.installments : ''}
                              onChange={(e) => setFinancingForm({...financingForm, installments: parseInt(e.target.value) || 1})}
                              className="w-full bg-white border-2 border-gray-200 rounded-lg p-2 font-black text-gray-700"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-black uppercase text-gray-400">{t.installmentAmount} ($)</label>
                          <input 
                            type="number"
                            value={financingForm.installmentAmount !== undefined ? financingForm.installmentAmount : ''}
                            onChange={(e) => setFinancingForm({...financingForm, installmentAmount: parseFloat(e.target.value) || 0})}
                            placeholder="Ej: 500"
                            className="w-full bg-white border-2 border-gray-200 rounded-lg p-2 font-black text-gray-700"
                          />
                        </div>

                        <div className="bg-yellow-100 p-3 rounded-xl border border-yellow-200">
                          <div className="flex justify-between text-[10px] font-black uppercase text-yellow-700">
                            <span>{t.sumDownPaymentInstallments}:</span>
                            <span>${(financingForm.downPayment + (financingForm.installments * (financingForm.installmentAmount || 0))).toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-[10px] font-black uppercase text-gray-500 mt-1">
                            <span>{t.totalSale}:</span>
                            <span>${(Number(total) || 0).toFixed(2)}</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-black uppercase text-gray-400">{t.paymentFrequency}</label>
                          <div className="flex gap-2">
                            {['semanal', 'quincenal', 'mensual'].map(f => (
                              <button 
                                key={f}
                                onClick={() => setFinancingForm({...financingForm, frequency: f as any})}
                                className={`flex-1 py-2 rounded-lg font-black text-[10px] uppercase transition-all ${
                                  financingForm.frequency === f 
                                  ? 'bg-yellow-500 text-white shadow-lg' 
                                  : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                                }`}
                              >
                                {f === 'semanal' ? t.freqWeekly : f === 'quincenal' ? t.freqBiweekly : t.freqMonthly}
                              </button>
                            ))}
                          </div>
                        </div>

                        {selectedCustomerId && (
                          <div className="bg-yellow-50 p-4 rounded-xl border-2 border-yellow-100 text-left">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-xs font-bold text-gray-500">{t.remainingAmount}:</span>
                              <span className="text-lg font-black text-yellow-700">${(total - financingForm.downPayment).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-bold text-gray-500">{t.amountPerInstallment}:</span>
                              <span className="text-lg font-black text-yellow-700">${((total - financingForm.downPayment) / financingForm.installments).toFixed(2)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : paymentMethod === 'tarjeta' ? (
                      <div className="space-y-6">
                        <label className="text-2xl font-bold text-gray-700 block">{t.cardPayment}</label>
                        <div className="bg-cyan-50 p-6 rounded-3xl border-2 border-cyan-100 space-y-6">
                           <div className="flex items-center gap-4 bg-white p-4 rounded-2xl border-2 border-cyan-100 mb-4">
                             <div className="bg-cyan-500 p-3 rounded-xl text-white">
                               <CreditCard size={32} />
                             </div>
                             <div className="text-left">
                               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t.voucherSafe}</p>
                               <p className="text-lg font-black text-cyan-700 italic">{t.voucherSafe}</p>
                             </div>
                           </div>

                          <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-cyan-700 tracking-widest pl-1 font-mono">{t.voucherRef}</label>
                            <input 
                              type="text"
                              value={cardForm.reference || ''}
                              onChange={(e) => setCardForm({ reference: e.target.value })}
                              placeholder="Ej: 000123456"
                              className="w-full bg-white border-2 border-cyan-200 rounded-2xl p-4 text-3xl font-black text-gray-800 focus:border-cyan-500 outline-none transition-all shadow-sm font-mono"
                              autoFocus
                            />
                          </div>
                          <p className="text-[10px] text-gray-400 font-bold text-center italic">{t.cardReference}</p>
                        </div>
                      </div>
                    ) : paymentMethod === 'transferencia' ? (
                      <div className="space-y-6">
                        <label className="text-2xl font-bold text-gray-700 block">{t.transferDetails}</label>
                        <div className="bg-purple-50 p-6 rounded-3xl border-2 border-purple-100 space-y-6">
                          <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-purple-700 tracking-widest pl-1">{t.destinationBank}</label>
                            <select 
                              value={transferForm.bank}
                              onChange={(e) => setTransferForm({...transferForm, bank: e.target.value})}
                              className="w-full bg-white border-2 border-purple-200 rounded-2xl p-4 font-bold text-gray-800 focus:border-purple-500 outline-none transition-all shadow-sm appearance-none cursor-pointer"
                            >
                              <option value="">{t.selectBank}</option>
                              {BANKS.map(bank => (
                                <option key={bank} value={bank}>{bank}</option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-purple-700 tracking-widest pl-1">{t.transferRef}</label>
                            <input 
                              type="text"
                              value={transferForm.reference || ''}
                              onChange={(e) => setTransferForm({...transferForm, reference: e.target.value})}
                              placeholder="Ej: 98213872"
                              className="w-full bg-white border-2 border-purple-200 rounded-2xl p-4 font-bold text-gray-800 focus:border-purple-500 outline-none transition-all shadow-sm"
                            />
                          </div>
                        </div>
                        <div className="p-4 bg-yellow-50 border-2 border-yellow-200 rounded-2xl text-left">
                          <p className="text-xs font-bold text-yellow-700">{t.transferVerificationNotice}</p>
                        </div>
                      </div>
                    ) : paymentMethod === 'dolares' ? (
                      <div className="space-y-6">
                        <label className="text-2xl font-bold text-gray-700 block">{t.usdPayment}</label>
                        <div className="bg-green-50 p-8 rounded-[2rem] border-2 border-green-200 shadow-inner space-y-6">
                          <div className="flex justify-between items-center bg-white p-4 rounded-2xl border-2 border-green-100">
                             <div className="text-left">
                               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t.exchangeRate}</p>
                               <div className="flex items-center gap-2">
                                 <span className="font-black text-green-600">1 USD =</span>
                                 <input 
                                   type="number"
                                   value={usdRate}
                                   onChange={(e) => setUsdRate(parseFloat(e.target.value) || 0)}
                                   className="w-16 bg-green-50 border-b-2 border-green-200 font-black text-green-700 outline-none text-center"
                                 />
                                 <span className="font-black text-green-600">DOP</span>
                               </div>
                             </div>
                             <div className="text-right">
                               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t.totalInUsd}</p>
                               <p className="text-2xl font-black text-gray-800">${(total / usdRate).toFixed(2)}</p>
                             </div>
                          </div>

                          <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-green-700 tracking-widest pl-1">{t.receivedUsd}</label>
                            <div className="relative">
                              <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-green-400" size={24} />
                              <input 
                                type="number"
                                value={usdPaidAmount || ''}
                                onChange={(e) => setUsdPaidAmount(e.target.value)}
                                placeholder="0.00"
                                className="w-full bg-white border-2 border-green-200 rounded-2xl p-4 pl-12 text-3xl font-black text-gray-800 focus:border-green-500 outline-none transition-all shadow-sm"
                                autoFocus
                              />
                            </div>
                          </div>

                          {parseFloat(usdPaidAmount) > (total / usdRate) && (
                            <motion.div 
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="bg-white p-6 rounded-2xl border-2 border-yellow-400 shadow-lg text-center"
                            >
                              <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">{t.changeInDop}</p>
                              <p className="text-4xl font-black text-red-600">
                                ${(parseFloat(usdPaidAmount) * usdRate - total).toFixed(2)}
                              </p>
                              <p className="text-[10px] font-bold text-yellow-600 mt-2 italic">Calculado a tasa de {usdRate} DOP/USD</p>
                            </motion.div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="mb-6 p-4 bg-blue-50 border-2 border-blue-100 rounded-2xl text-left">
                          <div className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">{t.billedTo}</div>
                          <div className="flex items-center justify-between">
                            <span className="text-xl font-black text-gray-800 uppercase italic">
                              {selectedCustomerId 
                                ? customersList.find(c => c.id === selectedCustomerId)?.name 
                                : t.genericClient}
                            </span>
                            <button 
                              onClick={() => {
                                setIsCheckoutOpen(false);
                                ventasSearchRef.current?.focus();
                              }}
                              className="text-xs font-bold text-blue-600 hover:underline"
                            >
                              {t.changeClient}
                            </button>
                          </div>
                          {selectedCustomerId && customersList.find(c => c.id === selectedCustomerId)?.rnc && (
                            <div className="text-xs font-bold text-gray-400">{taxIdLabel}: {customersList.find(c => c.id === selectedCustomerId)?.rnc}</div>
                          )}
                          {selectedCustomerId && customersList.find(c => c.id === selectedCustomerId)?.discountPercentage ? (
                            <div className="text-xs font-black text-green-600 uppercase mt-1">
                              {t.customerDiscountLabel}: {customersList.find(c => c.id === selectedCustomerId)?.discountPercentage}%
                            </div>
                          ) : null}
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <label className="text-2xl font-bold text-gray-700 whitespace-nowrap">{t.paidWith}</label>
                          <div className="relative flex-1">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-green-700 font-black text-2xl">$</span>
                            <input 
                              type="number"
                              value={paidAmount || ''}
                              onChange={(e) => setPaidAmount(e.target.value)}
                              className="w-full bg-white border-2 border-green-600 rounded-lg p-4 pl-10 text-3xl font-black text-green-700 outline-none focus:ring-4 focus:ring-green-100 transition-all"
                              autoFocus
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <label className="text-2xl font-bold text-gray-700 whitespace-nowrap">{t.yourChange}</label>
                          <div className="flex-1 text-left">
                            <span className="text-4xl font-black text-green-600">
                              ${change.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

              {/* Sidebar de Acciones */}
              <div className="w-full md:w-[325px] bg-blue-50 p-6 border-l-2 border-gray-200 flex flex-col gap-4 overflow-y-auto shrink-0 md:h-full">
                <button 
                  onClick={() => confirmSale('print')}
                  className="w-full bg-white border-2 border-gray-300 p-4 rounded-lg flex items-center gap-3 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all group"
                >
                  <div className="bg-gray-100 p-2 rounded group-hover:bg-blue-500">
                    <Printer size={20} className="text-gray-600 group-hover:text-white" />
                  </div>
                  <div className="text-left">
                    <div className="text-[10px] font-black opacity-60">F1</div>
                    <div className="font-bold leading-tight">{t.chargeAndPrint}</div>
                  </div>
                </button>

                <button 
                  onClick={() => confirmSale('whatsapp')}
                  className="w-full bg-white border-2 border-gray-300 p-4 rounded-lg flex items-center gap-3 hover:bg-green-600 hover:text-white hover:border-green-600 transition-all group"
                >
                  <div className="bg-gray-100 p-2 rounded group-hover:bg-green-500">
                    <MessageCircle size={20} className="text-green-600 group-hover:text-white" />
                  </div>
                  <div className="text-left">
                    <div className="text-[10px] font-black opacity-60">F3</div>
                    <div className="font-bold leading-tight">{t.chargeAndWhatsApp}</div>
                  </div>
                </button>

                <button 
                  onClick={() => confirmSale('none')}
                  className="w-full bg-white border-2 border-gray-300 p-4 rounded-lg flex items-center gap-3 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all group"
                >
                  <div className="bg-gray-100 p-2 rounded group-hover:bg-blue-500">
                    <Save size={20} className="text-gray-600 group-hover:text-white" />
                  </div>
                  <div className="text-left">
                    <div className="text-[10px] font-black opacity-60">F2</div>
                    <div className="font-bold leading-tight">{t.chargeOnly}</div>
                  </div>
                </button>

                <button 
                  onClick={() => confirmSale('pdf')}
                  className="w-full bg-white border-2 border-purple-300 p-4 rounded-lg flex items-center gap-3 hover:bg-purple-600 hover:text-white hover:border-purple-600 transition-all group shadow-sm"
                >
                  <div className="bg-purple-50 p-2 rounded group-hover:bg-purple-500">
                    <FileText size={20} className="text-purple-600 group-hover:text-white" />
                  </div>
                  <div className="text-left">
                    <div className="text-[10px] font-black opacity-60">F5</div>
                    <div className="font-bold leading-tight">{t.downloadPdfInvoice}</div>
                  </div>
                </button>

                <button 
                  onClick={() => setIsCheckoutOpen(false)}
                  className="w-full bg-white border-2 border-gray-300 p-4 rounded-lg flex items-center gap-3 hover:bg-red-600 hover:text-white hover:border-red-600 transition-all group"
                >
                  <div className="bg-gray-100 p-2 rounded group-hover:bg-red-500">
                    <X size={20} className="text-red-600 group-hover:text-white" />
                  </div>
                  <div className="text-left">
                    <div className="text-[10px] font-black opacity-60">ESC</div>
                    <div className="font-bold leading-tight">{t.cancel}</div>
                  </div>
                </button>

                <div className="mt-auto pt-8 border-t-2 border-blue-100">
                  <button 
                    onClick={() => setShowNoteDialog(true)}
                    className={`w-full border-2 p-4 rounded-lg flex items-center gap-3 transition-all mb-8 ${
                      saleNote ? 'bg-yellow-50 border-yellow-400 text-yellow-700' : 'bg-white border-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    <FileText size={20} className={saleNote ? 'text-yellow-600' : 'text-gray-400'} />
                    <div className="text-left">
                      <div className="text-[10px] font-black opacity-60">F4</div>
                      <div className="font-bold leading-tight">{saleNote ? t.editNotes : t.ticketNotes}</div>
                    </div>
                    {saleNote && <div className="ml-auto w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />}
                  </button>

                  <div className="text-center">
                    <h4 className="text-blue-900 font-black uppercase text-sm mb-1">{t.totalArticles}</h4>
                    <div className="text-6xl font-black text-blue-700">{totalItems}</div>
                  </div>
                </div>
              </div>

              {/* Modal de Notas */}
              <AnimatePresence>
                {showNoteDialog && (
                  <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setShowNoteDialog(false)}
                      className="absolute inset-0 bg-blue-900/40 backdrop-blur-sm"
                    />
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      className="bg-white rounded-3xl p-8 w-full max-w-md relative z-10 shadow-2xl border-4 border-blue-600"
                    >
                      <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center gap-3 text-blue-600">
                          <FileText size={24} />
                          <h3 className="text-2xl font-black uppercase tracking-tighter italic">{t.ticketNoteTitle}</h3>
                        </div>
                        <button onClick={() => setShowNoteDialog(false)} className="text-gray-400">
                          <X size={24} />
                        </button>
                      </div>

                      <div className="space-y-4">
                        <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest pl-1">{t.ticketNotePrompt}</p>
                        <textarea 
                          autoFocus
                          value={saleNote || ''}
                          onChange={(e) => setSaleNote(e.target.value)}
                          placeholder="Ej: Regalo para Juan, Frágil, Entregar en portería..."
                          rows={6}
                          className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 font-bold text-gray-800 outline-none focus:border-blue-500 transition-all resize-none"
                        />
                      </div>

                      <button 
                        onClick={() => setShowNoteDialog(false)}
                        className="w-full mt-8 bg-blue-600 text-white py-4 rounded-2xl font-black text-xl shadow-[0_6px_0_0_rgba(29,78,216,1)] active:translate-y-1 active:shadow-none transition-all"
                      >
                        {t.saveNote}
                      </button>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {/* Success Overlay Interno */}
              <AnimatePresence>
                {showSuccess && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-green-500 z-[110] flex flex-col items-center justify-center p-8 text-center text-white"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', damping: 12 }}
                    >
                      <CheckCircle size={120} className="mb-6" />
                    </motion.div>
                    <h2 className="text-5xl font-black mb-2 italic">{t.saleSuccess}</h2>
                    <p className="text-green-100 font-bold text-xl">{t.printingReceipt}</p>
                    {saleNote && (
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-6 p-4 bg-white/20 rounded-2xl border border-white/30 max-w-sm"
                      >
                        <p className="text-[10px] font-black uppercase tracking-widest text-yellow-300 mb-1">{t.ticketNoteTitle}:</p>
                        <p className="font-bold text-sm italic">"{saleNote}"</p>
                      </motion.div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Vista Previa de Cotización */}
      <AnimatePresence>
        {viewingQuotation && (
          <div className="fixed inset-0 z-[350] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewingQuotation(null)}
              className="absolute inset-0 bg-orange-950/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, y: 40, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 40, opacity: 0 }}
              className="bg-white rounded-[3rem] w-full max-w-2xl relative z-10 shadow-2xl overflow-hidden flex flex-col border-4 border-orange-400"
            >
              <div className="bg-orange-600 p-8 text-white flex justify-between items-center h-48 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-full opacity-10 flex flex-wrap gap-8 items-center justify-center pointer-events-none">
                  <FileText size={120} />
                  <FileText size={120} />
                  <FileText size={120} />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="bg-white/20 p-2 rounded-xl">
                      <FileText size={24} />
                    </div>
                    <span className="text-xs font-black uppercase tracking-widest text-orange-200">{t.quotationFormal}</span>
                  </div>
                  <h2 className="text-5xl font-black italic tracking-tighter uppercase leading-none">{t.budgetTitle}</h2>
                  <p className="text-orange-200 font-bold opacity-80 mt-1">ID: #{viewingQuotation.id.toString().slice(-8)}</p>
                </div>
                <button onClick={() => setViewingQuotation(null)} className="relative z-10 bg-white/20 hover:bg-white/30 p-3 rounded-full transition-colors">
                  <X size={28} />
                </button>
              </div>

              <div className="p-8 flex-1 overflow-y-auto custom-scrollbar bg-orange-50/30">
                <div className="grid grid-cols-2 gap-8 mb-8 bg-white p-6 rounded-[2rem] border-2 border-orange-100 shadow-sm">
                  <div className="space-y-4">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest pl-1">{t.seller}</span>
                      <div className="flex items-center gap-2 mt-1">
                        <User className="text-orange-400" size={16} />
                        <span className="font-bold text-gray-800 uppercase">{ticketConfig.storeName}</span>
                      </div>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest pl-1">{t.issuedDate}</span>
                      <div className="flex items-center gap-2 mt-1 text-gray-600 font-bold">
                        <Calendar size={16} />
                        <span>{new Date(viewingQuotation.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest pl-1">{t.navClientes}</span>
                      <div className="flex items-center gap-2 mt-1">
                        <Users className="text-orange-400" size={16} />
                        <span className="font-bold text-gray-800 uppercase">{viewingQuotation.customerName}</span>
                      </div>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase text-red-400 tracking-widest pl-1">{t.expirationDate}</span>
                      <div className="flex items-center gap-2 mt-1 text-red-600 font-bold">
                        <Clock size={16} />
                        <span>{new Date(viewingQuotation.validUntil).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-[2rem] border-2 border-orange-100 shadow-sm overflow-hidden mb-8">
                  <div className="bg-orange-50 px-6 py-4 border-b-2 border-orange-100 flex justify-between items-center">
                    <span className="text-xs font-black uppercase tracking-widest text-orange-600">{t.productDetails}</span>
                    <span className="bg-orange-600 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                      {viewingQuotation.items.length} Refs
                    </span>
                  </div>
                  <div className="p-6 space-y-4">
                    {viewingQuotation.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center gap-4 group">
                        <div className="flex-1">
                          <h5 className="font-black text-gray-800 uppercase text-sm leading-tight group-hover:text-orange-600 transition-colors">{item.name}</h5>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Cant: {item.quantity} x ${item.price.toFixed(2)}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-black text-gray-800">${(item.price * item.quantity).toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="bg-gray-50 p-6 border-t-2 border-orange-100 space-y-2">
                    <div className="flex justify-between text-xs font-bold text-gray-400 uppercase tracking-widest">
                      <span>{t.subtotal}</span>
                      <span className="text-gray-800 font-black">${(Number(viewingQuotation.subtotal) > 0 ? Number(viewingQuotation.subtotal) : (viewingQuotation.itbis > 0 ? Math.max(0, viewingQuotation.total - viewingQuotation.itbis) : viewingQuotation.total)).toFixed(2)}</span>
                    </div>
                    {viewingQuotation.itbis > 0 && (
                      <div className="flex justify-between text-xs font-bold text-gray-400 uppercase tracking-widest">
                        <span>{viewingQuotation.taxName || taxName} ({Number.isFinite(Number(viewingQuotation.taxRate)) ? Number(viewingQuotation.taxRate) : taxRate}%)</span>
                        <span className="text-gray-800 font-black">${viewingQuotation.itbis.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-2 text-3xl font-black text-orange-600 tracking-tighter uppercase italic">
                      <span>{t.guaranteedTotal}</span>
                      <span>${viewingQuotation.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-orange-100/50 p-6 rounded-[2rem] border-2 border-orange-200 border-dashed text-center">
                  <p className="text-xs font-black uppercase tracking-widest text-orange-700 italic mb-1">{t.legalNote}</p>
                  <p className="text-[10px] font-bold text-orange-600 leading-tight">
                    {t.quotationLegalText}
                  </p>
                </div>
              </div>

              <div className="p-8 bg-white border-t-4 border-orange-400 grid grid-cols-3 gap-4">
                <button 
                  onClick={() => handlePrintQuotation(viewingQuotation)}
                  className="flex items-center justify-center gap-3 bg-gray-100 hover:bg-gray-200 text-gray-700 py-5 rounded-2xl font-black uppercase tracking-widest transition-all"
                >
                  <Printer size={24} /> {t.print}
                </button>
                <button 
                  onClick={() => handleShareQuotationWhatsApp(viewingQuotation)}
                  className="flex items-center justify-center gap-3 bg-green-500 hover:bg-green-400 text-white py-5 rounded-2xl font-black uppercase tracking-widest shadow-[0_6px_0_0_rgba(21,128,61,1)] active:translate-y-1 active:shadow-none transition-all"
                >
                  <MessageCircle size={24} /> WhatsApp
                </button>
                <button 
                  onClick={() => convertQuotationToCart(viewingQuotation)}
                  className="flex items-center justify-center gap-3 bg-orange-600 hover:bg-orange-500 text-white py-5 rounded-2xl font-black uppercase tracking-widest shadow-[0_6px_0_0_rgba(154,52,18,1)] active:translate-y-1 active:shadow-none transition-all"
                >
                  <ShoppingCart size={24} /> {t.billQuote}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Poner en Espera */}
      <AnimatePresence>
        {showHoldDialog && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHoldDialog(false)}
              className="absolute inset-0 bg-red-950/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[2.5rem] border-4 border-yellow-400 p-8 w-full max-w-md relative z-10 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <div className="bg-red-600 p-3 rounded-2xl text-white">
                    <Clock size={24} />
                  </div>
                  <h3 className="text-2xl font-black text-gray-800 tracking-tighter uppercase italic">{t.holdAccountTitle}</h3>
                </div>
                <button 
                  onClick={() => setShowHoldDialog(false)}
                  className="text-gray-400 hover:text-red-600 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2 px-1">{t.accountIdentifier}</label>
                  <div className="relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                      <Tag size={20} />
                    </div>
                    <input 
                      autoFocus
                      type="text"
                      value={holdAccountName}
                      onChange={(e) => setHoldAccountName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') confirmHoldCart();
                        if (e.key === 'Escape') setShowHoldDialog(false);
                      }}
                      placeholder="Ej: Mesa 1, Juan Pérez..."
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl py-4 pl-12 pr-4 font-bold text-gray-800 outline-none focus:border-red-600 transition-all text-lg"
                    />
                  </div>
                  <p className="mt-2 text-[10px] font-bold text-gray-400 italic">{t.accountIdentifierHint}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-8">
                <button 
                  onClick={() => setShowHoldDialog(false)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-600 py-4 rounded-2xl font-black text-lg transition-all"
                >
                  {t.cancel}
                </button>
                <button 
                  onClick={confirmHoldCart}
                  className="bg-red-600 hover:bg-red-700 text-white py-4 rounded-2xl font-black text-lg shadow-[0_6px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none transition-all"
                >
                  {t.save}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Agregar Nota a Pre-Cuenta */}
      <AnimatePresence>
        {showPreCuentaNoteDialog && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowPreCuentaNoteDialog(false);
                setPreCuentaAccountToPrint(null);
              }}
              className="absolute inset-0 bg-red-950/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[2.5rem] border-4 border-red-600 p-8 w-full max-w-md relative z-10 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <div className="bg-red-600 p-3 rounded-2xl text-white">
                    <FileText size={24} />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-gray-800 tracking-tighter uppercase italic leading-none">{t.preReceiptNoteTitle}</h3>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">{t.preReceiptNoteSubtitle}</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setShowPreCuentaNoteDialog(false);
                    setPreCuentaAccountToPrint(null);
                  }}
                  className="text-gray-400 hover:text-red-600 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2 px-1">{t.preReceiptNotePrompt}</label>
                  <textarea 
                    autoFocus
                    value={preCuentaNote}
                    onChange={(e) => setPreCuentaNote(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        if (preCuentaAccountToPrint) {
                          handlePrintPreReceipt(preCuentaAccountToPrint, preCuentaNote, preCuentaPrinterSize);
                          setShowPreCuentaNoteDialog(false);
                          setPreCuentaAccountToPrint(null);
                        }
                      }
                      if (e.key === 'Escape') {
                        setShowPreCuentaNoteDialog(false);
                        setPreCuentaAccountToPrint(null);
                      }
                    }}
                    placeholder="Ej: Solo consumo directo, Descuento del 10% aplicado, etc..."
                    rows={3}
                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 font-bold text-gray-800 outline-none focus:border-red-600 transition-all text-lg resize-none"
                  />
                  <p className="mt-2 text-[10px] font-bold text-gray-400 italic">Presiona Enter para imprimir o Shift+Enter para nueva línea.</p>
                </div>

                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2 px-1">{t.preReceiptFormat}</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: '80mm', label: t.box80mm, icon: '📠' },
                      { id: '58mm', label: t.kitchen58mm, icon: '🍳' },
                      { id: 'office', label: t.letterA4, icon: '📄' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPreCuentaPrinterSize(opt.id as any)}
                        className={`p-3 rounded-xl border-2 font-bold text-center transition-all flex flex-col items-center justify-center gap-1 ${
                          preCuentaPrinterSize === opt.id 
                          ? 'border-red-600 bg-red-50 text-red-700 shadow-sm scale-[1.02]'
                          : 'border-gray-100 bg-gray-50 text-gray-500 hover:border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        <span className="text-xl">{opt.icon}</span>
                        <span className="text-[10px] uppercase font-black tracking-tight">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[9px] text-gray-400 font-bold leading-tight">
                    * Elige el formato correspondiente. Al abrirse la ventana de impresión, asegúrate de seleccionar el dispositivo físico correcto en tu navegador.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-8">
                <button 
                  onClick={() => {
                    setShowPreCuentaNoteDialog(false);
                    setPreCuentaAccountToPrint(null);
                  }}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-600 py-4 rounded-2xl font-black text-lg transition-all"
                >
                  {t.cancel}
                </button>
                <button 
                  onClick={() => {
                    if (preCuentaAccountToPrint) {
                      handlePrintPreReceipt(preCuentaAccountToPrint, preCuentaNote, preCuentaPrinterSize);
                      setShowPreCuentaNoteDialog(false);
                      setPreCuentaAccountToPrint(null);
                    }
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white py-4 rounded-2xl font-black text-lg shadow-[0_6px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  <Printer size={20} /> {t.print}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {/* Modal de Historial de Pagos de Financiamiento */}
      <AnimatePresence>
        {viewingHistoryId !== null && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-[120] flex items-center justify-center p-4"
            onClick={() => setViewingHistoryId(null)}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border-4 border-yellow-400"
              onClick={e => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-yellow-500 to-orange-500 p-8 text-white relative">
                <button 
                  onClick={() => setViewingHistoryId(null)}
                  className="absolute right-6 top-6 bg-white/20 hover:bg-white/30 p-2 rounded-full transition-colors"
                >
                  <X size={24} />
                </button>
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center text-3xl font-black backdrop-blur-sm border border-white/30">
                    {(() => {
                      const f = financingsList.find(x => x.id === viewingHistoryId);
                      return f ? f.customerName.charAt(0) : '?';
                    })()}
                  </div>
                  <div>
                    <h3 className="text-3xl font-black uppercase italic tracking-tighter">{t.paymentHistory}</h3>
                    <p className="font-bold opacity-80">
                      {financingsList.find(x => x.id === viewingHistoryId)?.customerName}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-8 flex-1 overflow-y-auto custom-scrollbar max-h-[60vh]">
                <div className="space-y-4">
                  {(() => {
                    const f = financingsList.find(x => x.id === viewingHistoryId);
                    if (!f) return null;
                    
                    const allPayments = [...f.payments].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                    
                    if (allPayments.length === 0) {
                      return (
                        <div className="text-center py-20 opacity-20">
                          <History size={80} className="mx-auto mb-4" />
                          <p className="text-2xl font-black uppercase tracking-widest">{t.noPaymentsRegistered}</p>
                        </div>
                      );
                    }

                    return (
                      <>
                        <div className="grid grid-cols-2 gap-4 mb-8">
                          <div className="bg-yellow-50 p-4 rounded-2xl border-2 border-yellow-100 text-center">
                            <span className="text-[10px] font-black uppercase text-yellow-600 block mb-1">{t.saleAmount}</span>
                            <span className="text-xl font-black text-gray-800">${f.totalAmount.toFixed(2)}</span>
                          </div>
                          <div className="bg-red-50 p-4 rounded-2xl border-2 border-red-100 text-center">
                            <span className="text-[10px] font-black uppercase text-red-600 block mb-1">{t.remainingBalance}</span>
                            <span className="text-xl font-black text-red-600">${f.remainingAmount.toFixed(2)}</span>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          {allPayments.map((p, idx) => (
                            <motion.div 
                              key={p.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.05 }}
                              className="bg-gray-50 p-5 rounded-3xl border-2 border-gray-100 flex flex-wrap justify-between items-center gap-3 group hover:border-green-300 transition-all shadow-sm"
                            >
                              <div className="flex items-center gap-5 min-w-0">
                                <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center text-green-600 shadow-inner shrink-0">
                                  <Check size={20} />
                                </div>
                                <div className="text-left min-w-0">
                                  <div className="text-sm font-black text-gray-800 uppercase tracking-tight line-clamp-1">{p.note}</div>
                                  <div className="text-[10px] font-bold text-gray-400 mt-0.5">
                                    {new Date(p.date).toLocaleString()} {p.method ? `• ${p.method.toUpperCase()}` : ''}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 ml-auto">
                                <div className="text-right mr-2">
                                  <div className="text-xl font-black text-green-600">+ ${p.amount.toFixed(2)}</div>
                                  <div className="text-[9px] font-black uppercase text-gray-300 tracking-widest">{t.confirmedPayment}</div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handlePrintFinancingReceipt(buildReceiptFromHistoryPayment(f, p))}
                                  className="p-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors cursor-pointer"
                                  title="Imprimir Recibo"
                                >
                                  <Printer size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadFinancingReceiptPDF(buildReceiptFromHistoryPayment(f, p))}
                                  className="p-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 transition-colors cursor-pointer"
                                  title="Descargar PDF"
                                >
                                  <FileText size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSendFinancingReceiptWhatsApp(buildReceiptFromHistoryPayment(f, p))}
                                  className="p-2.5 rounded-xl bg-green-50 hover:bg-green-100 text-green-600 transition-colors cursor-pointer"
                                  title="Enviar por WhatsApp"
                                >
                                  <MessageCircle size={16} />
                                </button>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="p-8 bg-gray-50 border-t-2 border-gray-100 flex justify-center">
                <button 
                  onClick={() => setViewingHistoryId(null)}
                  className="bg-yellow-500 text-white px-12 py-4 rounded-2xl font-black uppercase tracking-widest shadow-[0_5px_0_0_rgba(202,138,4,1)] active:translate-y-1 active:shadow-none transition-all flex items-center gap-2"
                >
                  {t.closeHistory}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de Comprobante / Recibo de Abono de Financiamiento */}
      <AnimatePresence>
        {lastFinancingReceipt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-md z-[140] flex items-center justify-center p-4"
            onClick={() => setLastFinancingReceipt(null)}
          >
            <motion.div
              initial={{ scale: 0.92, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 20 }}
              className="bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl border-4 border-amber-400 overflow-hidden flex flex-col max-h-[92vh]"
              onClick={e => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-6 text-white relative">
                <button
                  type="button"
                  onClick={() => setLastFinancingReceipt(null)}
                  className="absolute right-5 top-5 bg-white/20 hover:bg-white/30 p-2 rounded-xl transition-colors cursor-pointer"
                  title="Cerrar"
                >
                  <X size={20} />
                </button>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/30 shrink-0">
                    <CheckCircle2 size={30} />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-85 block">
                      Recibo #{lastFinancingReceipt.receiptId} • {new Date(lastFinancingReceipt.date).toLocaleString()}
                    </span>
                    <h3 className="text-2xl font-black uppercase italic tracking-tight">
                      {lastFinancingReceipt.isFullPayoff ? '¡Deuda Saldada!' : '¡Abono Registrado!'}
                    </h3>
                    <p className="text-xs font-bold opacity-90">{lastFinancingReceipt.customerName}</p>
                  </div>
                </div>
              </div>

              <div className="p-6 overflow-y-auto custom-scrollbar space-y-5">
                {/* Resumen Principal: Saldo Anterior, Abonado y Queda Debiendo */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-gray-50 border-2 border-gray-200 rounded-2xl p-4 text-center">
                    <span className="text-[10px] font-black uppercase text-gray-400 block">Saldo Anterior</span>
                    <span className="text-xl font-black text-gray-700">${lastFinancingReceipt.previousSelectedDebt.toFixed(2)}</span>
                  </div>
                  <div className="bg-green-50 border-2 border-green-300 rounded-2xl p-4 text-center">
                    <span className="text-[10px] font-black uppercase text-green-600 block">Abonado Hoy</span>
                    <span className="text-2xl font-black text-green-700">${lastFinancingReceipt.amountPaid.toFixed(2)}</span>
                  </div>
                  <div className={`rounded-2xl p-4 text-center border-2 ${
                    lastFinancingReceipt.remainingSelectedDebt <= 0.009
                      ? 'bg-green-50 border-green-400'
                      : 'bg-red-50 border-red-300'
                  }`}>
                    <span className={`text-[10px] font-black uppercase block ${
                      lastFinancingReceipt.remainingSelectedDebt <= 0.009 ? 'text-green-600' : 'text-red-500'
                    }`}>
                      Queda Debiendo
                    </span>
                    <span className={`text-2xl font-black ${
                      lastFinancingReceipt.remainingSelectedDebt <= 0.009 ? 'text-green-700' : 'text-red-600'
                    }`}>
                      ${lastFinancingReceipt.remainingSelectedDebt.toFixed(2)}
                    </span>
                  </div>
                </div>

                {lastFinancingReceipt.totalClientRemainingAfter > lastFinancingReceipt.remainingSelectedDebt + 0.009 && (
                  <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl px-4 py-3 flex items-center justify-between text-xs">
                    <span className="font-black uppercase text-amber-800">Saldo Total Pendiente en Carpeta del Cliente:</span>
                    <span className="text-base font-black text-red-600">${lastFinancingReceipt.totalClientRemainingAfter.toFixed(2)}</span>
                  </div>
                )}

                <div className="bg-gray-50 rounded-2xl border border-gray-200 p-4 space-y-2">
                  <div className="flex flex-wrap justify-between gap-2 text-xs font-bold text-gray-500 border-b border-gray-200 pb-2">
                    <span>Método: <strong className="text-gray-800 uppercase">{lastFinancingReceipt.paymentMethod}</strong></span>
                    <span>Cajero: <strong className="text-gray-800">{lastFinancingReceipt.cashier}</strong></span>
                  </div>
                  {lastFinancingReceipt.note && (
                    <div className="text-xs font-bold text-gray-600">
                      Concepto: <span className="text-gray-800">{lastFinancingReceipt.note}</span>
                    </div>
                  )}
                  <div className="space-y-1.5 pt-1">
                    {lastFinancingReceipt.contracts.map(c => (
                      <div key={String(c.financingId)} className="bg-white rounded-xl px-3 py-2 border border-gray-200 flex justify-between items-center text-xs">
                        <span className="font-black text-gray-700">Contrato #{String(c.financingId).slice(-6)}</span>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-green-600">Abonó: ${c.amountApplied.toFixed(2)}</span>
                          <span className="font-black text-red-600">Resta: ${c.newRemaining.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Opciones del Recibo: Imprimir, Descargar PDF, Enviar WhatsApp */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => handlePrintFinancingReceipt(lastFinancingReceipt)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 px-4 rounded-2xl font-black text-xs uppercase tracking-wider shadow-[0_4px_0_0_rgba(29,78,216,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Printer size={18} /> Imprimir Recibo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadFinancingReceiptPDF(lastFinancingReceipt)}
                    className="w-full bg-red-600 hover:bg-red-700 text-white py-3.5 px-4 rounded-2xl font-black text-xs uppercase tracking-wider shadow-[0_4px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FileText size={18} /> Descargar PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendFinancingReceiptWhatsApp(lastFinancingReceipt)}
                    className="w-full bg-green-600 hover:bg-green-700 text-white py-3.5 px-4 rounded-2xl font-black text-xs uppercase tracking-wider shadow-[0_4px_0_0_rgba(21,128,61,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MessageCircle size={18} /> Enviar WhatsApp
                  </button>
                </div>
              </div>

              <div className="p-5 bg-gray-50 border-t border-gray-200 flex justify-center">
                <button
                  type="button"
                  onClick={() => setLastFinancingReceipt(null)}
                  className="bg-gray-800 hover:bg-gray-900 text-white px-10 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all cursor-pointer"
                >
                  Listo / Cerrar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal para Seleccionar Empleado para el Turno */}
      <AnimatePresence>
        {showTurnEmployeeDialog && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-[150] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border-4 border-blue-500"
            >
              <div className="bg-gradient-to-r from-blue-600 to-blue-400 p-8 text-white relative text-center">
                <Ticket size={48} className="mx-auto mb-4 opacity-50" />
                <h3 className="text-3xl font-black uppercase italic tracking-tighter">{t.assignTurn}</h3>
                <p className="font-bold opacity-80">{t.selectEmployeePrompt}</p>
              </div>

              {(() => {
                const modalFilteredEmployees = (employeesList || []).filter(emp => {
                  const matchesSearch = (emp.name || '').toLowerCase().includes(turnEmployeeSearch.toLowerCase()) ||
                                        (emp.phone || '').toLowerCase().includes(turnEmployeeSearch.toLowerCase());
                  const matchesArea = turnEmployeeAreaFilter === 'Todos' || emp.area === turnEmployeeAreaFilter;
                  return matchesSearch && matchesArea && emp.active;
                });

                return (
                  <>
                    <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
                      <div>
                        <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block mb-2">{t.responsibleEmployeeName}</label>
                        <input 
                          type="text"
                          value={manualTurnEmployeeName}
                          onChange={(e) => {
                            setManualTurnEmployeeName(e.target.value);
                            setSelectedTurnEmployeeId(null);
                          }}
                          placeholder={t.typeOrSelectEmployee}
                          className="w-full bg-gray-50 border-2 border-gray-200 rounded-2xl p-4 font-bold text-gray-800 focus:border-blue-500 outline-none transition-all shadow-sm uppercase"
                          autoFocus
                        />
                      </div>

                      {/* Buscador y filtro rápido por área */}
                      {employeesList.length > 0 && (
                        <div className="space-y-3">
                          <div className="flex gap-2">
                            <div className="relative flex-1">
                              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                              <input 
                                type="text"
                                placeholder={t.searchByName}
                                value={turnEmployeeSearch}
                                onChange={(e) => setTurnEmployeeSearch(e.target.value)}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-gray-700 outline-none focus:border-blue-500"
                              />
                            </div>
                            
                            <select 
                              value={turnEmployeeAreaFilter}
                              onChange={(e) => setTurnEmployeeAreaFilter(e.target.value)}
                              className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-[10px] font-black uppercase text-gray-600 outline-none"
                            >
                              <option value="Todos">{t.allAreas}</option>
                              {employeeAreas.map(area => (
                                <option key={area} value={area}>{area}</option>
                              ))}
                            </select>
                          </div>

                          <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block mb-1">{t.selectFromStaff}</label>
                          <div className="grid grid-cols-2 gap-3 max-h-56 overflow-y-auto p-1 custom-scrollbar">
                            {modalFilteredEmployees.map(emp => (
                              <button
                                key={emp.id}
                                onClick={() => {
                                  setSelectedTurnEmployeeId(emp.id);
                                  setManualTurnEmployeeName(emp.name);
                                }}
                                className={`p-3 rounded-2xl border-2 transition-all flex items-center gap-3 text-left ${
                                  selectedTurnEmployeeId === emp.id 
                                  ? 'bg-blue-50 border-blue-500 text-blue-800 shadow-inner' 
                                  : 'bg-white border-gray-100 text-gray-700 hover:border-blue-200'
                                }`}
                              >
                                <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border-2 border-white bg-gray-100 flex items-center justify-center">
                                  {emp.photo ? (
                                    <img src={emp.photo} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                  ) : (
                                    <span className="font-black text-xs text-blue-600 bg-blue-50 w-full h-full flex items-center justify-center uppercase">
                                      {emp.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                                    </span>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-black text-xs uppercase truncate leading-tight" title={emp.name}>{emp.name}</p>
                                  <span className="text-[9px] font-bold text-blue-600 uppercase tracking-wider">{emp.area}</span>
                                </div>
                              </button>
                            ))}

                            {modalFilteredEmployees.length === 0 && (
                              <div className="col-span-2 py-6 text-center text-[10px] font-black uppercase text-gray-400 tracking-widest bg-gray-50 rounded-xl border border-dashed border-gray-200">
                                {t.noEmployeeMatch}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {employeesList.length === 0 && (
                        <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-4 text-center text-amber-800">
                          <p className="text-xs font-black uppercase tracking-wider mb-1">{t.noStaffRegistered}</p>
                          <p className="text-[10px] font-bold leading-normal">
                            Puede registrar su equipo con fotos y áreas organizacionales en 
                            <strong className="block mt-1">PANEL DE USUARIOS &gt; PERSONAL DE TRABAJO</strong>
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="p-8 bg-gray-50 border-t-2 border-gray-100 flex gap-4">
                      <button 
                        onClick={() => setShowTurnEmployeeDialog(false)}
                        className="flex-1 py-4 rounded-2xl font-black uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-all font-bold"
                      >
                        {t.cancel}
                      </button>
                      <button 
                        onClick={handleConfirmGenerateTurn}
                        disabled={isProcessingTurn || !manualTurnEmployeeName.trim()}
                        className={`flex-1 ${isProcessingTurn || !manualTurnEmployeeName.trim() ? 'bg-gray-400 cursor-not-allowed shadow-none translate-y-1' : 'bg-blue-600 shadow-[0_5px_0_0_rgba(29,78,216,1)] active:translate-y-1 active:shadow-none'} text-white py-4 rounded-2xl font-black uppercase tracking-widest transition-all`}
                      >
                        {isProcessingTurn ? t.generating : t.generateTurn}
                      </button>
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Finalizar Turno de Trabajo */}
      <AnimatePresence>
        {showFinishShiftModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-md z-[260] flex items-center justify-center p-4"
            onClick={() => setShowFinishShiftModal(false)}
          >
            <motion.div
              initial={{ scale: 0.92, y: 24 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 24 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl border-4 border-purple-500 overflow-hidden flex flex-col max-h-[92vh]"
            >
              {(() => {
                const cutoffEnd = finishShiftCutoffTime || new Date().toISOString();
                const cashierLabel = currentUser?.name || currentUser?.username || 'Cajero';
                const modalReport = computeCorteReportData(activeShiftStart, cutoffEnd, cashierLabel, 'Cierre de Turno', initialCash);
                const expectedCash = Number(initialCash || 0) + Number(modalReport.summary.cash || 0) + Number(modalReport.summary.dolares || 0);
                const cashDiff = countedCash - (Number(initialCash || 0) + Number(modalReport.summary.cash || 0));

                return (
                  <>
                    <div className="bg-gradient-to-r from-purple-700 to-indigo-600 p-6 sm:p-8 text-white flex justify-between items-start gap-4">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-purple-200 block mb-1">Cierre de Turno de Caja</span>
                        <h3 className="text-2xl sm:text-3xl font-black uppercase italic tracking-tighter leading-none">Finalizar Turno</h3>
                        <p className="text-xs font-bold text-purple-100 mt-2">
                          Cajero: <span className="uppercase text-yellow-300 font-black">{cashierLabel}</span>
                        </p>
                      </div>
                      <button
                        onClick={() => setShowFinishShiftModal(false)}
                        className="bg-white/15 hover:bg-white/25 p-2.5 rounded-full transition-colors cursor-pointer"
                      >
                        <X size={22} />
                      </button>
                    </div>

                    <div className="p-6 sm:p-8 overflow-y-auto custom-scrollbar space-y-5">
                      {/* Horario exacto congelado del corte */}
                      <div className="bg-purple-50 border-2 border-purple-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="block text-[9px] font-black uppercase text-purple-500 tracking-widest">Inicio de Turno</span>
                          <span className="font-black text-gray-800 text-sm">{formatShiftDateTime(activeShiftStart)}</span>
                        </div>
                        <div>
                          <span className="block text-[9px] font-black uppercase text-purple-500 tracking-widest">Hora Exacta de Corte</span>
                          <span className="font-black text-purple-900 text-sm">{formatShiftDateTime(cutoffEnd)}</span>
                        </div>
                      </div>

                      {/* Resumen numérico del rango */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3">
                          <span className="block text-[9px] font-black uppercase text-gray-400">Facturado Turno</span>
                          <span className="text-lg font-black text-gray-800">${modalReport.profitMetrics.collectedSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          <span className="block text-[9px] font-bold text-gray-400">{modalReport.validSalesCount} ventas</span>
                        </div>
                        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-3">
                          <span className="block text-[9px] font-black uppercase text-yellow-700">Balance Esperado</span>
                          <span className="text-lg font-black text-red-700">${expectedCash.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          <span className="block text-[9px] font-bold text-yellow-700">Base + Efectivo + USD</span>
                        </div>
                        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3">
                          <span className="block text-[9px] font-black uppercase text-blue-600">Bancos / Tarjetas</span>
                          <span className="text-lg font-black text-blue-700">${(modalReport.summary.card + modalReport.summary.transfer).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          <span className="block text-[9px] font-bold text-blue-500">Gastos: -${modalReport.summary.expenses.toFixed(2)}</span>
                        </div>
                        <div className="bg-green-50 border-2 border-green-300 rounded-2xl p-3">
                          <span className="block text-[9px] font-black uppercase text-green-700">Ganancia Real Turno</span>
                          <span className="text-lg font-black text-green-700">${modalReport.profitMetrics.netProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          <span className="block text-[9px] font-bold text-green-600">Beneficio neto</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-xs">
                        <span className="font-bold text-gray-500 uppercase">Efectivo contado en arqueo: <strong className="text-gray-800">${countedCash.toFixed(2)}</strong></span>
                        <span className={`font-black uppercase ${cashDiff === 0 ? 'text-blue-600' : cashDiff > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          Diferencia: {cashDiff > 0 ? '+' : ''}${cashDiff.toFixed(2)} ({cashDiff === 0 ? 'Cuadre Exacto' : cashDiff > 0 ? 'Sobrante' : 'Faltante'})
                        </span>
                      </div>

                      {/* Descarga PDF / Imprimir con el rango exacto */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => handleExportCortePDF({ startIso: activeShiftStart, endIso: cutoffEnd, cashier: cashierLabel, label: 'Cierre de Turno' })}
                          className="w-full bg-red-600 hover:bg-red-700 text-white py-3.5 px-4 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_4px_0_0_rgba(185,28,28,1)] active:translate-y-1 active:shadow-none transition-all cursor-pointer"
                        >
                          <FileText size={18} /> Descargar Reporte PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrintCorteDeCaja({ startIso: activeShiftStart, endIso: cutoffEnd, cashier: cashierLabel, label: 'Cierre de Turno' })}
                          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 px-4 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_4px_0_0_rgba(29,78,216,1)] active:translate-y-1 active:shadow-none transition-all cursor-pointer"
                        >
                          <Printer size={18} /> Imprimir Reporte
                        </button>
                      </div>

                      <label className="flex items-center gap-3 bg-amber-50 border-2 border-amber-200 rounded-2xl p-4 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={switchCashierAfterFinish}
                          onChange={(e) => setSwitchCashierAfterFinish(e.target.checked)}
                          className="w-5 h-5 accent-purple-600 cursor-pointer"
                        />
                        <div className="text-xs">
                          <span className="font-black text-amber-900 uppercase block">Cambiar de cajero al finalizar</span>
                          <span className="font-bold text-amber-700">Reinicia la cuenta en $0.00 y abre la pantalla de acceso para el nuevo cajero.</span>
                        </div>
                      </label>
                    </div>

                    <div className="p-6 bg-gray-50 border-t-2 border-gray-100 flex flex-col sm:flex-row gap-3">
                      <button
                        type="button"
                        onClick={() => setShowFinishShiftModal(false)}
                        className="sm:w-1/3 py-4 rounded-2xl font-black uppercase tracking-widest text-gray-500 bg-gray-200 hover:bg-gray-300 transition-all cursor-pointer text-xs"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmFinishShift}
                        className="sm:w-2/3 py-4 px-6 rounded-2xl font-black uppercase tracking-wider text-white bg-purple-600 hover:bg-purple-700 shadow-[0_5px_0_0_rgba(126,34,206,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer text-sm"
                      >
                        <LogOut size={18} /> Confirmar Finalizar Turno y Reiniciar Cuenta
                      </button>
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Info */}
      <footer className="max-w-[1800px] mx-auto px-4 lg:px-6 pb-12 flex flex-col sm:flex-row justify-between items-center gap-4 text-gray-400 font-bold text-sm">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <User size={16} /> {t.cashier}: <span className="text-red-600 italic uppercase">{currentUser?.name || t.guest}</span>
          </div>
          <div className="h-4 w-px bg-gray-300" />
          <div className="flex items-center gap-2">
            <Package size={16} /> {t.terminal}: <span className="text-red-600">POS-01</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {t.systemStatus}: <span className="flex items-center gap-1 text-green-600"><CheckCircle size={14} /> {isSyncing ? t.syncing : t.online}</span>
        </div>
      </footer>

      <style>{`
        html {
          scrollbar-gutter: stable;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.2);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.3);
        }
      `}</style>
    </div>
  );
}
