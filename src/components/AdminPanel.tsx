import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertCircle,
  BadgeCheck,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Download,
  ExternalLink,
  Factory,
  FileSpreadsheet,
  ImagePlus,
  LogOut,
  PackagePlus,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Upload,
  Users,
} from 'lucide-react';
import {
  AdminSettings,
  ORDER_STATUS_STAGES,
  Order,
  OrderStatus,
  PRODUCT_CATEGORIES,
  PartnerAccount,
  Product,
  ProductCategory,
} from '../types';
import {
  calculateListingPrice,
  formatINR,
  getAppDiscountPercent,
  getSmartSizeOptionsForProduct,
  maskAccountNumber,
  maskUpiId,
  stripExternalStoreNames,
} from '../utils/pricing';
import { ParsedShareResult } from '../utils/smartLinkParser';
import { ensureFourProductImages, storage } from '../utils/storage';
import { ProductIllustration, SVG_PRESET_KEYS } from './ProductIllustration';
import { SmartPasteBox } from './SmartPasteBox';

interface AdminPanelProps {
  products: Product[];
  orders: Order[];
  partners: PartnerAccount[];
  settings: AdminSettings;
  onAddProduct: (product: Product) => void;
  onBulkAddProducts: (products: Product[]) => void;
  onDeleteProduct: (productId: string) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onSyncOrders: (syncedOrders: Order[], syncedAt: string, knownIds: string[]) => void;
  onSyncItems: () => void;
  onUpdateSettings: (next: AdminSettings) => void;
  onDeletePartner: (partnerId: string) => void;
  onLogout: () => void;
  onBackToStore: () => void;
}

type AdminTab = 'quick-add' | 'bulk-upload' | 'orders' | 'catalog' | 'partners';

interface ParsedBulkRow {
  rowNum: number;
  title: string;
  category: Exclude<ProductCategory, 'All'>;
  image_url: string;
  supplier_base_price: number;
  product_link: string;
  stock_quantity: number;
  status: 'valid' | 'duplicate' | 'invalid';
  reason?: string;
}

const TITLE_SUGGESTIONS = [
  'Stainless Steel Electric Kettle 1.8L',
  'Wireless ANC Bluetooth Earbuds Pro',
  'Vegan Leather Structured Office Tote',
  'Vitamin C + Niacinamide Brightening Serum',
  'AMOLED Bluetooth Calling Smartwatch',
  'USB Rechargeable Portable Fruit Blender',
  '6-Piece Airtight Pantry Container Set',
  'Copper-Insulated Vacuum Water Bottle 1L',
];

const SOURCE_LINK_PREFIXES = [
  'https://supplier.indiamart.com/item/',
  'https://supplier.meesho.com/wholesale/',
  'https://glowroad.com/supplier/',
  'https://amazon.in/dp/',
];

const PRICE_PRESETS = [350, 490, 650, 850, 1150, 1490];
const STOCK_PRESETS = [20, 35, 50, 100];

function normalizeCategory(raw: string): Exclude<ProductCategory, 'All'> {
  const clean = (raw || '').trim().toLowerCase();
  if (clean.includes('kid') || clean.includes('child')) return 'Kids';
  if (clean.includes('jean') || clean.includes('denim')) return 'Jeans';
  if (clean.includes('kurti') || clean.includes('kurta')) return 'Kurti';
  if (clean.includes('night') || clean.includes('sleep') || clean.includes('pyjama'))
    return 'Night Wear';
  if (clean.includes('winter') || clean.includes('hoodie') || clean.includes('jacket'))
    return 'Winter';
  if (clean.includes('groc') || clean.includes('rice') || clean.includes('atta') || clean.includes('food'))
    return 'Grocery';
  if (clean.includes('mobile') || clean.includes('laptop') || clean.includes('phone') || clean.includes('tablet'))
    return 'Mobile & Laptops';
  if (clean.includes('artific') || clean.includes('jewel') || clean.includes('kundan'))
    return 'Artificial';
  if (clean.includes('shirt')) return 'Shirt';
  if (clean.includes('women') || clean.includes('ladies') || clean.includes('saree'))
    return 'Women';
  if (clean === 'men' || clean.includes('mens')) return 'Men';
  if (clean.includes('elect')) return 'Electronics';
  if (clean.includes('home') || clean.includes('kitchen')) return 'Home & Kitchen';
  if (clean.includes('fash') || clean.includes('bag') || clean.includes('shoe'))
    return 'Fashion';
  if (clean.includes('beauty') || clean.includes('skin') || clean.includes('groom'))
    return 'Beauty';
  return 'Daily Essentials';
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  products,
  orders,
  partners,
  settings,
  onAddProduct,
  onBulkAddProducts,
  onDeleteProduct,
  onUpdateOrderStatus,
  onSyncOrders,
  onSyncItems,
  onUpdateSettings,
  onDeletePartner,
  onLogout,
  onBackToStore,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('quick-add');
  const [uploadMode, setUploadMode] = useState<'auto-link' | 'manual'>('auto-link');

  // 1-Click Quick Add + Smart Suggestions State
  const [title, setTitle] = useState('');
  const [category, setCategory] =
    useState<Exclude<ProductCategory, 'All'>>('Home & Kitchen');
  const [imageUrl, setImageUrl] = useState('svg:kettle');
  const [galleryImages, setGalleryImages] = useState<string[]>(() =>
    ensureFourProductImages('svg:kettle')
  );
  const [sizesInput, setSizesInput] = useState('Standard, Medium, Large');
  const [colorsInput, setColorsInput] = useState(
    'Royal Navy, Sunset Orange, Emerald, Black'
  );
  const [supplierPrice, setSupplierPrice] = useState('750');
  const [rawSourcePriceHint, setRawSourcePriceHint] = useState<number | null>(null);
  const [productLink, setProductLink] = useState('');
  const [stockQty, setStockQty] = useState('40');
  const [description, setDescription] = useState('');
  const [isGeneratingAiImgs, setIsGeneratingAiImgs] = useState(false);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [usedAiImages, setUsedAiImages] = useState(false);
  const [quickAddError, setQuickAddError] = useState('');
  const [quickAddSuccess, setQuickAddSuccess] = useState('');
  const manualTouchRef = useRef({
    title: false,
    description: false,
    price: false,
  });

  // Bulk Upload State
  const [parsedRows, setParsedRows] = useState<ParsedBulkRow[]>([]);
  const [bulkFileName, setBulkFileName] = useState('');
  const [bulkMessage, setBulkMessage] = useState('');

  // Orders & Items Sync State
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSyncingItems, setIsSyncingItems] = useState(false);
  const [copiedResellerId, setCopiedResellerId] = useState(false);

  // Admin & Reseller ID Settings State
  const [resellerIdInput, setResellerIdInput] = useState(settings.resellerId);
  const [resellerStoreInput, setResellerStoreInput] = useState(
    settings.resellerStoreName
  );
  const [markupInput, setMarkupInput] = useState(String(settings.markupPercent));
  const [adminUpiInput, setAdminUpiInput] = useState('');
  const [adminBankName, setAdminBankName] = useState(
    settings.settlementBank?.bankName || ''
  );
  const [adminAccHolder, setAdminAccHolder] = useState(
    settings.settlementBank?.accountHolderName || ''
  );
  const [adminAccNum, setAdminAccNum] = useState('');
  const [adminIfsc, setAdminIfsc] = useState(
    settings.settlementBank?.ifscCode || ''
  );
  const [settingsMsg, setSettingsMsg] = useState('');

  // Live Pricing Preview
  const numericSupplierPrice = Math.max(0, Number(supplierPrice) || 0);
  const previewListingPrice = calculateListingPrice(
    numericSupplierPrice,
    settings.markupPercent
  );
  const previewDiscountPct = getAppDiscountPercent(previewListingPrice);
  const previewFinalCustomerPrice = Math.max(
    0,
    previewListingPrice -
      Math.round((previewListingPrice * previewDiscountPct) / 100)
  );
  const previewNetProfit = previewFinalCustomerPrice - numericSupplierPrice;

  const matchingTitleHints = useMemo(() => {
    const q = title.trim().toLowerCase();
    if (!q) return TITLE_SUGGESTIONS.slice(0, 4);
    return TITLE_SUGGESTIONS.filter((s) => s.toLowerCase().includes(q)).slice(
      0,
      4
    );
  }, [title]);

  const orderStats = useMemo(() => {
    const totalOrders = orders.length;
    const totalSales = orders.reduce((sum, o) => sum + o.final_paid_amount, 0);
    const totalNetProfit = orders.reduce((sum, o) => sum + o.net_profit, 0);
    const newCount = orders.filter((o) => o.is_new_for_admin).length;
    return { totalOrders, totalSales, totalNetProfit, newCount };
  }, [orders]);

  const sortedOrders = useMemo(
    () =>
      [...orders].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      ),
    [orders]
  );

  const handleCopyResellerId = async () => {
    try {
      await navigator.clipboard.writeText(settings.resellerId);
      setCopiedResellerId(true);
      window.setTimeout(() => setCopiedResellerId(false), 1800);
    } catch {
      setCopiedResellerId(true);
      window.setTimeout(() => setCopiedResellerId(false), 1800);
    }
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    if (files.length === 0) return;
    Promise.all(
      files.map(
        (file) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve(typeof reader.result === 'string' ? reader.result : '');
            reader.readAsDataURL(file);
          })
      )
    ).then(async (urls) => {
      const valid = urls.filter(Boolean);
      if (valid.length === 0) return;

      setImageUrl(valid[0]);
      setGalleryImages(
        ensureFourProductImages(
          valid[0],
          valid,
          imageUrl.startsWith('svg:') ? imageUrl : 'svg:organizer'
        )
      );

      // Call AI Vision analyzer so manual image upload auto-fills Full Title, Category & Long Deep Description
      setIsAnalyzingImage(true);
      setQuickAddError('');
      try {
        const resp = await fetch('/api/analyze-product-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageDataUrl: valid[0],
            hintCategory: category,
          }),
        });
        if (resp.ok) {
          const aiData = (await resp.json()) as {
            title?: string;
            category?: Exclude<ProductCategory, 'All'>;
            description?: string;
            sizes?: string[];
            colors?: string[];
            estimatedPrice?: number;
            estimated_price?: number;
          };
          if (aiData.category) {
            setCategory(aiData.category);
          }
          if (aiData.title && (!manualTouchRef.current.title || title.trim().length < 5)) {
            setTitle(stripExternalStoreNames(aiData.title));
          }
          if (aiData.description && (!manualTouchRef.current.description || !description.trim())) {
            setDescription(stripExternalStoreNames(aiData.description));
          }
          if (aiData.sizes && aiData.sizes.length > 0) {
            setSizesInput(aiData.sizes.join(', '));
          }
          if (aiData.colors && aiData.colors.length > 0) {
            setColorsInput(aiData.colors.join(', '));
          }
          const aiPrice = aiData.estimatedPrice ?? aiData.estimated_price;
          if (
            aiPrice &&
            aiPrice > 0 &&
            !productLink.trim() &&
            (!manualTouchRef.current.price || !supplierPrice || supplierPrice === '750')
          ) {
            setSupplierPrice(String(Math.round(aiPrice)));
          }
          setQuickAddSuccess(
            'AI analyzed your uploaded photo and auto-filled Title, Category, Sizes, Price & Deep Description (editable manually)!'
          );
          window.setTimeout(() => setQuickAddSuccess(''), 4500);
        }
      } catch {
        // Keep uploaded photo cleanly even if network call fails
      } finally {
        setIsAnalyzingImage(false);
      }
    });
  };

  const handleGenerateAiSimilarImages = async () => {
    setIsGeneratingAiImgs(true);
    setQuickAddError('');
    try {
      const resp = await fetch('/api/generate-product-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || `${category} Product`,
          category,
          colors: colorsInput
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean),
          count: 4,
        }),
      });
      const data = (await resp.json()) as {
        images?: string[];
      };
      if (data.images && data.images.length > 0) {
        const four = ensureFourProductImages(
          data.images[0],
          data.images,
          imageUrl.startsWith('svg:') ? imageUrl : 'svg:organizer'
        );
        setImageUrl(four[0]);
        setGalleryImages(four);
        setUsedAiImages(true);
        setQuickAddSuccess(
          `Generated ${data.images.length} similar shining studio product images!`
        );
      } else {
        const four = ensureFourProductImages(
          imageUrl,
          galleryImages,
          imageUrl.startsWith('svg:') ? imageUrl : 'svg:organizer'
        );
        setGalleryImages(four);
        setQuickAddSuccess('4 multi-angle shining views prepared.');
      }
    } catch {
      const four = ensureFourProductImages(imageUrl, galleryImages);
      setGalleryImages(four);
    } finally {
      setIsGeneratingAiImgs(false);
    }
  };

  const resetQuickAddForm = () => {
    setTitle('');
    setCategory('Daily Essentials');
    setProductLink('');
    setSupplierPrice('');
    setRawSourcePriceHint(null);
    setDescription('');
    setSizesInput(getSmartSizeOptionsForProduct('Daily Essentials', '').join(', '));
    setColorsInput('Royal Navy, Sunset Orange, Black');
    setImageUrl('svg:organizer');
    setGalleryImages(ensureFourProductImages('svg:organizer'));
    setUsedAiImages(false);
    setQuickAddError('');
    manualTouchRef.current = { title: false, description: false, price: false };
  };

  const handleSmartAutoFillResult = (parsed: ParsedShareResult) => {
    const cleanT = stripExternalStoreNames(parsed.title || '');
    const cat = parsed.category || 'Daily Essentials';
    setTitle(cleanT);
    setCategory(cat);
    setProductLink(parsed.product_link || '');
    setRawSourcePriceHint(parsed.raw_source_price ?? null);
    setSupplierPrice(
      parsed.supplier_base_price && parsed.supplier_base_price > 0
        ? String(parsed.supplier_base_price)
        : ''
    );
    setSizesInput(
      parsed.sizes && parsed.sizes.length > 0
        ? parsed.sizes.join(', ')
        : getSmartSizeOptionsForProduct(cat, cleanT).join(', ')
    );
    setColorsInput(
      parsed.colors && parsed.colors.length > 0
        ? parsed.colors.join(', ')
        : 'Royal Navy, Sunset Orange'
    );
    setDescription(stripExternalStoreNames(parsed.prose || ''));
    const imgs = ensureFourProductImages(
      parsed.images?.[0] || parsed.suggested_image_url,
      parsed.images,
      parsed.suggested_image_url
    );
    setImageUrl(imgs[0]);
    setGalleryImages(imgs);
    setUsedAiImages((parsed.aiGeneratedCount || 0) > 0);
    manualTouchRef.current = { title: true, description: true, price: true };
  };

  const handlePasteSourceLink = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        setProductLink(text.trim());
      }
    } catch {
      setProductLink('');
      setQuickAddError('Clipboard read permission unavailable — please paste URL manually.');
    }
  };

  const handleQuickPublish = (e: React.FormEvent) => {
    e.preventDefault();
    setQuickAddError('');
    setQuickAddSuccess('');

    if (!title.trim() || title.trim().length < 3) {
      setQuickAddError('Please enter a valid Product Title.');
      return;
    }
    if (!numericSupplierPrice || numericSupplierPrice <= 0) {
      setQuickAddError('Please enter a valid Product Amount (> ₹0).');
      return;
    }

    const parsedSizes = sizesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedColors = colorsInput
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const cleanTitle = stripExternalStoreNames(title.trim());
    const finalGallery = ensureFourProductImages(
      imageUrl.trim() || 'svg:kettle',
      galleryImages,
      imageUrl.startsWith('svg:') ? imageUrl : 'svg:kettle'
    );
    const cleanFinalProse = stripExternalStoreNames(
      description.trim() ||
        `${cleanTitle} — Curated ${category} essential with verified quality finish, multiple size/colour options, and 25%–40% Extra Discount by This App.`
    );

    const newProduct: Product = {
      id: `prod-${Date.now()}`,
      title: cleanTitle,
      category,
      image_url: finalGallery[0],
      images: finalGallery,
      sizes:
        parsedSizes.length > 0
          ? parsedSizes
          : getSmartSizeOptionsForProduct(category, cleanTitle),
      colors: parsedColors.length > 0 ? parsedColors : ['Royal Navy', 'Sunset Orange'],
      prose: cleanFinalProse,
      supplier_base_price: Math.round(numericSupplierPrice),
      product_link: productLink.trim() || `https://homeshop.in/catalog/${Date.now()}`,
      stock_quantity: Math.max(1, Number(stockQty) || 25),
      rating: 4.8,
      reviews_count: 1,
      description: cleanFinalProse,
      created_at: new Date().toISOString(),
      ai_generated_images: usedAiImages,
    };

    onAddProduct(newProduct);
    setTitle('');
    setProductLink('');
    setRawSourcePriceHint(null);
    setDescription('');
    setUsedAiImages(false);
    manualTouchRef.current = { title: false, description: false, price: false };
    setQuickAddSuccess(
      `"${newProduct.title}" published with ${finalGallery.length} photos, smart sizes & colours!`
    );
    window.setTimeout(() => setQuickAddSuccess(''), 3500);
  };

  const handleDownloadTemplate = (format: 'xlsx' | 'csv') => {
    const sampleRows = [
      {
        title: 'Ceramic Pour-Over Coffee Maker Set',
        category: 'Home & Kitchen',
        image_url: 'svg:kettle',
        supplier_base_price: 820,
        product_link: 'https://supplier.indiamart.com/item/ceramic-coffee-set',
        stock_quantity: 30,
      },
      {
        title: 'StudioBass Neckband Wireless Earphones',
        category: 'Electronics',
        image_url: 'svg:earbuds',
        supplier_base_price: 580,
        product_link: 'https://supplier.meesho.com/wholesale/studiobass-neckband',
        stock_quantity: 45,
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'HomeShop_Products');
    XLSX.writeFile(
      workbook,
      format === 'xlsx'
        ? 'homeshop_bulk_template.xlsx'
        : 'homeshop_bulk_template.csv',
      { bookType: format }
    );
  };

  const handleBulkFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkFileName(file.name);
    setBulkMessage('');

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        firstSheet,
        { defval: '' }
      );

      const existingTitles = new Set(
        products.map((p) => p.title.trim().toLowerCase())
      );
      const existingLinks = new Set(
        products.map((p) => p.product_link.trim().toLowerCase())
      );
      const seenInFile = new Set<string>();

      const evaluated: ParsedBulkRow[] = rawRows.map((row, idx) => {
        const rowTitle = String(row.title ?? row.Title ?? '').trim();
        const rowCat = normalizeCategory(
          String(row.category ?? row.Category ?? 'Daily Essentials')
        );
        const rowImg = String(row.image_url ?? row.Image_URL ?? 'svg:organizer').trim();
        const rowPrice = Number(
          row.supplier_base_price ?? row.Supplier_Base_Price ?? 0
        );
        const rowLink = String(row.product_link ?? row.Product_Link ?? '').trim();
        const rowStock = Math.max(
          1,
          Number(row.stock_quantity ?? row.Stock_Quantity ?? 25) || 25
        );

        if (!rowTitle || !Number.isFinite(rowPrice) || rowPrice <= 0) {
          return {
            rowNum: idx + 2,
            title: rowTitle || '(Missing Title)',
            category: rowCat,
            image_url: rowImg || 'svg:organizer',
            supplier_base_price: rowPrice || 0,
            product_link: rowLink,
            stock_quantity: rowStock,
            status: 'invalid',
            reason: 'Missing title or valid supplier_base_price',
          };
        }

        const keyTitle = rowTitle.toLowerCase();
        const keyLink = rowLink.toLowerCase();

        if (
          existingTitles.has(keyTitle) ||
          (keyLink && existingLinks.has(keyLink)) ||
          seenInFile.has(keyTitle)
        ) {
          return {
            rowNum: idx + 2,
            title: rowTitle,
            category: rowCat,
            image_url: rowImg || 'svg:organizer',
            supplier_base_price: Math.round(rowPrice),
            product_link: rowLink || 'https://supplier.homeshop.in/item',
            stock_quantity: rowStock,
            status: 'duplicate',
            reason: 'Already in store or duplicate row',
          };
        }

        seenInFile.add(keyTitle);
        return {
          rowNum: idx + 2,
          title: rowTitle,
          category: rowCat,
          image_url: rowImg || 'svg:organizer',
          supplier_base_price: Math.round(rowPrice),
          product_link:
            rowLink || `https://supplier.homeshop.in/item/${idx + 1}`,
          stock_quantity: rowStock,
          status: 'valid',
        };
      });

      setParsedRows(evaluated);
    } catch {
      setBulkMessage('Unable to parse file. Please upload a valid .xlsx, .xls, or .csv.');
      setParsedRows([]);
    }
  };

  const handleSyncBulkProducts = () => {
    const validRows = parsedRows.filter((r) => r.status === 'valid');
    if (validRows.length === 0) return;

    const newProducts: Product[] = validRows.map((row, idx) => {
      const cleanT = stripExternalStoreNames(row.title);
      const imgs = ensureFourProductImages(row.image_url);
      const prose = `${cleanT} — Bulk-synced ${row.category} product with verified quality & 25%–40% Extra Discount by This App.`;
      return {
        id: `prod-bulk-${Date.now()}-${idx}`,
        title: cleanT,
        category: row.category,
        image_url: imgs[0],
        images: imgs,
        sizes: getSmartSizeOptionsForProduct(row.category, cleanT),
        colors: ['Royal Navy', 'Sunset Orange', 'Black'],
        prose,
        supplier_base_price: row.supplier_base_price,
        product_link: row.product_link,
        stock_quantity: row.stock_quantity,
        rating: 4.7,
        reviews_count: 12,
        description: prose,
        created_at: new Date().toISOString(),
      };
    });

    onBulkAddProducts(newProducts);
    setBulkMessage(
      `Synced ${newProducts.length} new product(s) to Customer Storefront (skipped ${
        parsedRows.filter((r) => r.status === 'duplicate').length
      } duplicates).`
    );
    setParsedRows([]);
    setBulkFileName('');
  };

  const handleSyncLatestOrders = () => {
    setIsSyncing(true);
    window.setTimeout(() => {
      const freshOrders = storage.loadOrders();
      const knownSet = new Set(settings.knownOrderIds || []);
      const updatedOrders = freshOrders.map((o) => ({
        ...o,
        is_new_for_admin: !knownSet.has(o.id) ? true : o.is_new_for_admin,
      }));
      const allIds = updatedOrders.map((o) => o.id);
      const nowIso = new Date().toISOString();
      onSyncOrders(updatedOrders, nowIso, allIds);
      setIsSyncing(false);
    }, 550);
  };

  const handleSyncLatestItems = () => {
    setIsSyncingItems(true);
    window.setTimeout(() => {
      onSyncItems();
      setIsSyncingItems(false);
    }, 450);
  };

  const handleExportOrdersCsv = () => {
    const exportRows = sortedOrders.map((o) => ({
      Order_ID: o.id,
      Reseller_ID: o.reseller_id || settings.resellerId,
      Order_Date: new Date(o.created_at).toLocaleString('en-IN'),
      Customer_Name: o.customer_name,
      Customer_Mobile: o.customer_mobile,
      Delivery_Address: [
        o.delivery_address.street,
        o.delivery_address.landmark ? `Near ${o.delivery_address.landmark}` : '',
        o.delivery_address.block ? `Block ${o.delivery_address.block}` : '',
        o.delivery_address.district ? `Dist. ${o.delivery_address.district}` : '',
        `${o.delivery_address.city}, ${o.delivery_address.state} - ${o.delivery_address.pincode}`,
      ]
        .filter(Boolean)
        .join(', '),
      Items: o.items
        .map(
          (i) =>
            `${i.title} (x${i.quantity}${i.selectedSize ? `, ${i.selectedSize}` : ''}${
              i.selectedColor ? `, ${i.selectedColor}` : ''
            })`
        )
        .join(' | '),
      Return_Policy:
        o.return_policy === 'WRONG_DEFECTED_ONLY'
          ? 'Only Wrong/Defected (-3%)'
          : 'All Issue Easy Return',
      Source_Product_Links: o.items.map((i) => i.product_link).join(' | '),
      Supplier_Base_Cost_INR: o.supplier_base_cost_total,
      Customer_Paid_Amount_INR: o.final_paid_amount,
      Net_Profit_INR: o.net_profit,
      Payment_Method: o.payment_method,
      Status: o.status,
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Orders');
    XLSX.writeFile(wb, 'homeshop_orders_export.csv', { bookType: 'csv' });
  };

  const handleSaveAdminSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const nextMarkup = Math.min(100, Math.max(5, Number(markupInput) || 15));
    const cleanResellerId =
      resellerIdInput.trim().toUpperCase().replace(/\s+/g, '-') ||
      settings.resellerId;
    const cleanStoreName =
      resellerStoreInput.trim() || settings.resellerStoreName;

    const nextSettings: AdminSettings = {
      ...settings,
      resellerId: cleanResellerId,
      resellerStoreName: cleanStoreName,
      markupPercent: nextMarkup,
      settlementUpi: adminUpiInput.trim().includes('@')
        ? {
            upiId: adminUpiInput.trim(),
            verified: true,
            linkedAt: new Date().toISOString(),
          }
        : settings.settlementUpi,
      settlementBank:
        adminAccNum.trim().length >= 9 && adminBankName.trim()
          ? {
              accountHolderName: adminAccHolder.trim() || 'HomeShop Admin',
              bankName: adminBankName.trim(),
              accountNumber: adminAccNum.trim(),
              ifscCode: adminIfsc.trim().toUpperCase(),
              linkedAt: new Date().toISOString(),
            }
          : settings.settlementBank,
    };
    onUpdateSettings(nextSettings);
    setResellerIdInput(cleanResellerId);
    setResellerStoreInput(cleanStoreName);
    setAdminUpiInput('');
    setAdminAccNum('');
    setSettingsMsg('Reseller ID, markup & settlement details updated.');
    window.setTimeout(() => setSettingsMsg(''), 3000);
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-12">
      {/* Admin Top Header with Reseller ID & Sync Latest Items */}
      <section className="bg-navy-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-orange-300 font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>Verified Reseller Admin · 92XXXXXX17</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-white">
              <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />
              Reseller ID:{' '}
              <span className="font-mono font-bold text-orange-300">
                {settings.resellerId}
              </span>
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {settings.resellerStoreName} — Command Center
          </h1>
          <p className="text-xs sm:text-sm text-white/75">
            Retail Markup: +{settings.markupPercent}% · Customer Storefront Discount: 25%–40% Extra by This App
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyResellerId}
            className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copiedResellerId ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>
              {copiedResellerId ? 'Copied ID' : `Copy ${settings.resellerId}`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleSyncLatestItems}
            disabled={isSyncingItems}
            className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-70"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isSyncingItems ? 'animate-spin' : ''}`}
            />
            <span>{isSyncingItems ? 'Syncing...' : 'Sync Latest Items'}</span>
          </button>

          <button
            type="button"
            onClick={onBackToStore}
            className="px-3.5 py-2.5 rounded-xl bg-white text-navy-900 hover:bg-orange-50 text-xs font-bold transition-colors cursor-pointer"
          >
            View Storefront
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="px-3.5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </section>

      {/* Admin Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar bg-white border border-slate-200 rounded-2xl p-2">
        {[
          { id: 'quick-add' as AdminTab, label: '1-Click Quick Add', icon: PackagePlus },
          { id: 'bulk-upload' as AdminTab, label: 'Excel / CSV Bulk Upload', icon: FileSpreadsheet },
          {
            id: 'orders' as AdminTab,
            label: `Order List & Profit (${orders.length})`,
            icon: ShoppingBag,
          },
          {
            id: 'partners' as AdminTab,
            label: `Resellers & Mfg (${partners.length})`,
            icon: Users,
          },
          {
            id: 'catalog' as AdminTab,
            label: 'Reseller ID, Catalog & Settings',
            icon: Settings,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 1-Click Quick Add + Smart Link & Share-Text Auto-Fill */}
      {activeTab === 'quick-add' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleQuickPublish}
            className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5"
          >
            <div>
              <h2 className="text-lg font-bold text-navy-900">
                Upload Product to HomeShop
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose between Auto Upload by Link Paste OR Manual Upload Product.
              </p>
            </div>

            {/* Separate Auto Upload by Link Paste & Manual Upload Product Mode Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setUploadMode('auto-link')}
                className={`p-3 rounded-2xl border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                  uploadMode === 'auto-link'
                    ? 'border-orange-500 bg-gradient-to-r from-orange-50 to-amber-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-orange-300'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    uploadMode === 'auto-link'
                      ? 'bg-orange-500 text-white'
                      : 'bg-orange-100 text-orange-600'
                  }`}
                >
                  <ClipboardPaste className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-black text-navy-900">
                    Auto Upload by Link Paste
                  </p>
                  <p className="text-[10.5px] font-semibold text-slate-500 truncate">
                    Paste product URL / share text to auto-fill
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setUploadMode('manual');
                  resetQuickAddForm();
                }}
                className={`p-3 rounded-2xl border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                  uploadMode === 'manual'
                    ? 'border-navy-900 bg-gradient-to-r from-indigo-50 to-sky-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-indigo-300'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    uploadMode === 'manual'
                      ? 'bg-navy-900 text-white'
                      : 'bg-indigo-100 text-navy-900'
                  }`}
                >
                  <Upload className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-black text-navy-900">
                    Manual Upload Product
                  </p>
                  <p className="text-[10.5px] font-semibold text-slate-500 truncate">
                    Upload photo first + manual fill / AI assist
                  </p>
                </div>
              </button>
            </div>

            {uploadMode === 'auto-link' && (
              <SmartPasteBox
                onAutoFill={handleSmartAutoFillResult}
                onResetForm={resetQuickAddForm}
              />
            )}

            {/* STEP 1 FOR MANUAL UPLOAD: Image Upload First -> AI Auto-Fills Title & Deep Description */}
            <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-extrabold text-navy-900">
                  1. Upload Product Photo First (AI auto-fills Title &amp; Deep Description — or Edit Manually)
                </label>
                <button
                  type="button"
                  onClick={handleGenerateAiSimilarImages}
                  disabled={isGeneratingAiImgs}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                >
                  {isGeneratingAiImgs
                    ? 'Generating AI Photos...'
                    : 'AI Similar 4 Photos'}
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <label className="h-11 px-4 rounded-xl bg-gradient-to-r from-navy-900 to-indigo-700 hover:brightness-110 text-white text-xs font-extrabold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-xs">
                  <ImagePlus className="w-4 h-4" />
                  <span>
                    {isAnalyzingImage
                      ? 'AI Reading Photo...'
                      : 'Upload Photo (Auto-Fill by AI)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryUpload}
                    className="sr-only"
                  />
                </label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setGalleryImages(ensureFourProductImages(e.target.value));
                  }}
                  placeholder="Or paste https://... image URL"
                  className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              {/* 4+ Gallery Thumbnail Preview */}
              <div className="grid grid-cols-4 gap-2 pt-1">
                {galleryImages.slice(0, 4).map((gImg, idx) => (
                  <div
                    key={idx}
                    className="aspect-square rounded-xl overflow-hidden border border-orange-200 bg-white"
                  >
                    <ProductIllustration
                      imageUrl={gImg}
                      title={`Preview ${idx + 1}`}
                      className="!p-1"
                    />
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                {SVG_PRESET_KEYS.slice(0, 8).map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => {
                      setImageUrl(preset.key);
                      setGalleryImages(ensureFourProductImages(preset.key));
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      imageUrl === preset.key
                        ? 'bg-orange-500 text-white'
                        : 'bg-white text-slate-600 hover:bg-orange-50 border border-slate-200'
                    }`}
                  >
                    {preset.key}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                2. Full Product Title (No external store names)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  manualTouchRef.current.title = e.target.value.trim().length > 0;
                  setTitle(e.target.value);
                }}
                placeholder="Full descriptive product title (auto-filled from link or uploaded image)"
                list="admin-title-suggestions"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
              />
              <datalist id="admin-title-suggestions">
                {TITLE_SUGGESTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              <div className="flex flex-wrap gap-1.5">
                {matchingTitleHints.map((hint) => (
                  <button
                    key={hint}
                    type="button"
                    onClick={() => {
                      manualTouchRef.current.title = true;
                      setTitle(hint);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-orange-50 text-[11px] font-medium text-slate-600 hover:text-orange-700 transition-colors cursor-pointer"
                  >
                    + {hint}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const nextCat = e.target.value as Exclude<ProductCategory, 'All'>;
                    setCategory(nextCat);
                    setSizesInput(
                      getSmartSizeOptionsForProduct(nextCat, title).join(', ')
                    );
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-orange-500 focus:outline-none"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Stock Quantity
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm tabular-nums focus:border-orange-500 focus:outline-none"
                  />
                  <div className="flex items-center gap-1">
                    {STOCK_PRESETS.map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setStockQty(String(qty))}
                        className="px-2.5 h-11 rounded-xl bg-slate-100 hover:bg-orange-50 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        {qty}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category-Smart Sizes (comma separated)
                </label>
                <input
                  type="text"
                  value={sizesInput}
                  onChange={(e) => setSizesInput(e.target.value)}
                  placeholder="Years for Kids, UK 5-10 for Shoes, S-XXXL for Apparel"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Synced Colours (comma separated)
                </label>
                <input
                  type="text"
                  value={colorsInput}
                  onChange={(e) => setColorsInput(e.target.value)}
                  placeholder="Royal Navy, Sunset Orange, Black"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Product Amount (₹ — Auto +44% on Pasted Links)
                </label>
                <input
                  type="number"
                  min={1}
                  value={supplierPrice}
                  onChange={(e) => {
                    manualTouchRef.current.price = true;
                    setSupplierPrice(e.target.value);
                    setRawSourcePriceHint(null);
                  }}
                  placeholder="e.g. 750"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-bold tabular-nums focus:border-orange-500 focus:outline-none"
                />
                {rawSourcePriceHint && rawSourcePriceHint > 0 && (
                  <p className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
                    Source Price {formatINR(rawSourcePriceHint)} + 44% Markup ={' '}
                    {formatINR(numericSupplierPrice)}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {PRICE_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        manualTouchRef.current.price = true;
                        setSupplierPrice(String(p));
                        setRawSourcePriceHint(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-orange-50 text-[11px] font-semibold tabular-nums text-slate-700 cursor-pointer"
                    >
                      ₹{p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Source / Reference Product Link (Admin Only — Hidden from Users)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={productLink}
                    onChange={(e) => setProductLink(e.target.value)}
                    placeholder="https://supplier.com/item/..."
                    list="admin-source-prefixes"
                    className="flex-1 h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handlePasteSourceLink}
                    className="px-3 h-11 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-navy-900 flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    <span>Paste</span>
                  </button>
                </div>
                <datalist id="admin-source-prefixes">
                  {SOURCE_LINK_PREFIXES.map((pref) => (
                    <option key={pref} value={pref} />
                  ))}
                </datalist>
                <div className="flex flex-wrap gap-1.5">
                  {SOURCE_LINK_PREFIXES.map((pref) => (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => setProductLink(pref)}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-orange-50 text-[10px] font-medium text-slate-600 truncate max-w-[140px] cursor-pointer"
                    >
                      {pref.replace('https://', '')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Long Deep Product Description &amp; Full Details (Editable)
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => {
                  manualTouchRef.current.description = e.target.value.trim().length > 0;
                  setDescription(e.target.value);
                }}
                placeholder="Full detailed specifications, material build, usage guide, warranty & return details (no external shopping site names)..."
                className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            {quickAddError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                {quickAddError}
              </p>
            )}
            {quickAddSuccess && (
              <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{quickAddSuccess}</span>
              </p>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white font-extrabold text-sm shadow-sm transition-all cursor-pointer"
            >
              {uploadMode === 'manual'
                ? 'Manual Upload & Publish Product Now'
                : 'Publish Auto-Filled Product Now'}
            </button>
          </form>

          {/* Live Margin & Customer Card Preview */}
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-navy-900">
                Live +{settings.markupPercent}% Margin Preview
              </h3>

              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                <ProductIllustration
                  imageUrl={imageUrl}
                  title={title || 'Product Preview'}
                />
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Supplier Base Cost</span>
                  <span className="font-bold tabular-nums text-navy-900">
                    {formatINR(numericSupplierPrice)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Store Listing Price (+{settings.markupPercent}%)</span>
                  <span className="font-bold tabular-nums text-navy-900">
                    {formatINR(previewListingPrice)}
                  </span>
                </div>
                <div className="flex justify-between text-orange-600">
                  <span>Customer Checkout ({previewDiscountPct}% App OFF)</span>
                  <span className="font-bold tabular-nums">
                    {formatINR(previewFinalCustomerPrice)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-100 flex justify-between text-emerald-700 font-bold text-sm">
                  <span>Est. Net Profit / Unit</span>
                  <span className="tabular-nums">
                    +{formatINR(previewNetProfit)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Bulk Excel / CSV Upload */}
      {activeTab === 'bulk-upload' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-navy-900">
                Bulk Upload via Excel / CSV File
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Required columns: <code className="font-mono text-navy-900">title</code>,{' '}
                <code className="font-mono text-navy-900">category</code>,{' '}
                <code className="font-mono text-navy-900">image_url</code>,{' '}
                <code className="font-mono text-navy-900">supplier_base_price</code>,{' '}
                <code className="font-mono text-navy-900">product_link</code>,{' '}
                <code className="font-mono text-navy-900">stock_quantity</code>.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleDownloadTemplate('xlsx')}
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:border-orange-400 text-xs font-semibold text-navy-900 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-orange-500" />
                <span>Sample Excel (.xlsx)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTemplate('csv')}
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:border-orange-400 text-xs font-semibold text-navy-900 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-navy-800" />
                <span>Sample CSV (.csv)</span>
              </button>
            </div>
          </div>

          <label className="block border-2 border-dashed border-slate-300 hover:border-orange-500 rounded-2xl p-8 text-center cursor-pointer bg-slate-50/60 transition-colors">
            <Upload className="w-8 h-8 text-orange-500 mx-auto mb-2" />
            <p className="text-sm font-bold text-navy-900">
              {bulkFileName || 'Click to select .xlsx, .xls, or .csv spreadsheet'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Duplicates are automatically skipped and all valid rows sync directly to your storefront.
            </p>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleBulkFileChange}
              className="sr-only"
            />
          </label>

          {bulkMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{bulkMessage}</span>
            </div>
          )}

          {parsedRows.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <span className="text-emerald-700">
                    Valid: {parsedRows.filter((r) => r.status === 'valid').length}
                  </span>
                  <span className="text-amber-600">
                    Duplicates: {parsedRows.filter((r) => r.status === 'duplicate').length}
                  </span>
                  <span className="text-rose-600">
                    Invalid: {parsedRows.filter((r) => r.status === 'invalid').length}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={parsedRows.filter((r) => r.status === 'valid').length === 0}
                  onClick={handleSyncBulkProducts}
                  className="px-5 h-10 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  Sync New Products to Customer Store
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">Row</th>
                      <th className="px-3 py-2.5 font-semibold">Title</th>
                      <th className="px-3 py-2.5 font-semibold">Category</th>
                      <th className="px-3 py-2.5 font-semibold">Supplier Cost</th>
                      <th className="px-3 py-2.5 font-semibold">Stock</th>
                      <th className="px-3 py-2.5 font-semibold">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.map((row) => (
                      <tr key={row.rowNum}>
                        <td className="px-3 py-2.5 font-mono">{row.rowNum}</td>
                        <td className="px-3 py-2.5 font-semibold text-navy-900">
                          {row.title}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{row.category}</td>
                        <td className="px-3 py-2.5 tabular-nums font-semibold">
                          {formatINR(row.supplier_base_price)}
                        </td>
                        <td className="px-3 py-2.5 tabular-nums">{row.stock_quantity}</td>
                        <td className="px-3 py-2.5">
                          {row.status === 'valid' && (
                            <span className="text-emerald-700 font-semibold">
                              Ready to Sync
                            </span>
                          )}
                          {row.status === 'duplicate' && (
                            <span className="text-amber-600 font-semibold">
                              Skipped ({row.reason})
                            </span>
                          )}
                          {row.status === 'invalid' && (
                            <span className="text-rose-600 font-semibold flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5" /> {row.reason}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Order List & Profit + Sync Latest Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-navy-900">
                Customer Order List & Profit Fulfillment
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Reseller ID: <span className="font-mono font-bold text-navy-900">{settings.resellerId}</span> · Last Synced:{' '}
                {settings.lastSyncedAt
                  ? new Date(settings.lastSyncedAt).toLocaleString('en-IN')
                  : 'Not synced yet'}
                {orderStats.newCount > 0 && (
                  <span className="ml-2 font-bold text-orange-600">
                    · {orderStats.newCount} NEW order(s)
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSyncLatestOrders}
                disabled={isSyncing}
                className="px-4 h-10 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-70"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`}
                />
                <span>{isSyncing ? 'Syncing Orders...' : 'Sync Latest Orders'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportOrdersCsv}
                className="px-4 h-10 rounded-xl border border-slate-200 hover:border-navy-900 text-navy-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export Orders to Excel (.csv)</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <p className="text-xs font-semibold text-slate-500">Total Orders</p>
              <p className="text-2xl font-extrabold text-navy-900 tabular-nums mt-1">
                {orderStats.totalOrders}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <p className="text-xs font-semibold text-slate-500">Total Sales</p>
              <p className="text-2xl font-extrabold text-navy-900 tabular-nums mt-1">
                {formatINR(orderStats.totalSales)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">
                  Total Net Profit
                </p>
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
                +{formatINR(orderStats.totalNetProfit)}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {sortedOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono text-sm font-extrabold text-navy-900">
                      #{order.id}
                    </span>
                    {order.is_new_for_admin && (
                      <span className="px-2 py-0.5 rounded-md bg-orange-500 text-white text-[10px] font-extrabold tracking-wide">
                        NEW
                      </span>
                    )}
                    <span className="text-xs font-mono text-slate-500">
                      Reseller: {order.reseller_id || settings.resellerId}
                    </span>
                    <span className="text-xs text-slate-500">
                      · {new Date(order.created_at).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`status-${order.id}`}
                      className="text-xs font-semibold text-slate-500"
                    >
                      Stage:
                    </label>
                    <select
                      id={`status-${order.id}`}
                      value={order.status}
                      onChange={(e) =>
                        onUpdateOrderStatus(
                          order.id,
                          e.target.value as OrderStatus
                        )
                      }
                      className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-navy-900 focus:border-orange-500 focus:outline-none cursor-pointer"
                    >
                      {ORDER_STATUS_STAGES.map((stage) => (
                        <option key={stage} value={stage}>
                          {stage}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1">
                    <p className="font-bold text-navy-900">Customer Details</p>
                    <p className="text-slate-700 font-medium">
                      {order.customer_name} · {order.customer_mobile}
                    </p>
                    <p className="text-slate-500">
                      {order.delivery_address.street}
                      {order.delivery_address.landmark
                        ? `, Near ${order.delivery_address.landmark}`
                        : ''}
                      {order.delivery_address.block
                        ? `, Block ${order.delivery_address.block}`
                        : ''}
                      {order.delivery_address.district
                        ? `, Dist. ${order.delivery_address.district}`
                        : ''}
                      , {order.delivery_address.city},{' '}
                      {order.delivery_address.state} - {order.delivery_address.pincode}
                    </p>
                    <p className="text-slate-500">
                      Payment:{' '}
                      {order.payment_method === 'COD'
                        ? 'Cash on Delivery'
                        : `Online (${order.payment_reference})`}{' '}
                      · Policy:{' '}
                      <span className="font-semibold text-emerald-700">
                        {order.return_policy === 'WRONG_DEFECTED_ONLY'
                          ? 'Wrong/Defected Only (-3%)'
                          : 'All Issue Easy Return'}
                      </span>
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="font-bold text-navy-900">
                      Items &amp; Hidden Source Links (Fulfillment)
                    </p>
                    <ul className="space-y-1.5">
                      {order.items.map((item, idx) => (
                        <li
                          key={`${item.productId}-${idx}`}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="text-slate-700 truncate">
                            {item.title} (x{item.quantity}
                            {item.selectedSize ? `, ${item.selectedSize}` : ''}
                            {item.selectedColor ? `, ${item.selectedColor}` : ''})
                          </span>
                          <a
                            href={item.product_link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-orange-600 hover:underline font-semibold shrink-0"
                          >
                            <span>Supplier Link</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5">
                    <div className="flex justify-between text-slate-600">
                      <span>Supplier Base Cost</span>
                      <span className="font-semibold tabular-nums">
                        {formatINR(order.supplier_base_cost_total)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Customer Paid</span>
                      <span className="font-bold text-navy-900 tabular-nums">
                        {formatINR(order.final_paid_amount)}
                      </span>
                    </div>
                    <div className="pt-1.5 border-t border-slate-200 flex justify-between text-emerald-700 font-bold">
                      <span>Net Profit Earned</span>
                      <span className="tabular-nums">
                        +{formatINR(order.net_profit)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Reseller ID, Catalog & Settlement Settings */}
      {activeTab === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-navy-900">
                  Active Store Catalog ({products.length})
                </h2>
                <span className="text-xs text-slate-500">
                  Supplier cost & source links visible to Admin only
                </span>
              </div>
              <button
                type="button"
                onClick={handleSyncLatestItems}
                disabled={isSyncingItems}
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:border-orange-500 text-xs font-semibold text-navy-900 flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-orange-500 ${
                    isSyncingItems ? 'animate-spin' : ''
                  }`}
                />
                <span>Sync Latest Items</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Product</th>
                    <th className="px-3 py-2.5 font-semibold">Category</th>
                    <th className="px-3 py-2.5 font-semibold">Base Cost</th>
                    <th className="px-3 py-2.5 font-semibold">
                      Listing (+{settings.markupPercent}%)
                    </th>
                    <th className="px-3 py-2.5 font-semibold">Source</th>
                    <th className="px-3 py-2.5 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((prod) => (
                    <tr key={prod.id}>
                      <td className="px-3 py-2.5 font-semibold text-navy-900 max-w-[200px] truncate">
                        {prod.title}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">
                        {prod.category}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">
                        {formatINR(prod.supplier_base_price)}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums font-bold text-navy-900">
                        {formatINR(
                          calculateListingPrice(
                            prod.supplier_base_price,
                            settings.markupPercent
                          )
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <a
                          href={prod.product_link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-orange-600 hover:underline inline-flex items-center gap-1 font-medium"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          aria-label={`Delete ${prod.title}`}
                          onClick={() => onDeleteProduct(prod.id)}
                          className="w-7 h-7 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleSaveAdminSettings}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 h-fit"
          >
            <h2 className="text-base font-bold text-navy-900">
              Reseller ID for My App & Margin
            </h2>

            <div className="space-y-3 p-3.5 rounded-xl bg-orange-50/70 border border-orange-200/80">
              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">
                  My App Reseller ID
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={resellerIdInput}
                    onChange={(e) => setResellerIdInput(e.target.value)}
                    placeholder="HS-RES-9217"
                    className="flex-1 h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-mono font-bold uppercase focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setResellerIdInput(
                        `HS-RES-${Math.floor(1000 + Math.random() * 9000)}`
                      )
                    }
                    className="px-2.5 h-10 rounded-xl bg-white border border-slate-200 hover:border-orange-400 text-[11px] font-semibold text-navy-900 cursor-pointer"
                  >
                    New ID
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">
                  Reseller App / Store Name
                </label>
                <input
                  type="text"
                  value={resellerStoreInput}
                  onChange={(e) => setResellerStoreInput(e.target.value)}
                  placeholder="HomeShop Reseller App"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Retail Markup Percentage (%)
              </label>
              <input
                type="number"
                min={5}
                max={100}
                value={markupInput}
                onChange={(e) => setMarkupInput(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-bold tabular-nums focus:border-orange-500 focus:outline-none"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Default +15% over supplier_base_price.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-semibold text-navy-900">
                Linked Settlement Account (Masked)
              </p>
              <p className="font-mono text-slate-600">
                Admin: 92XXXXXX17 · ID: {settings.resellerId}
              </p>
              {settings.settlementUpi && (
                <p className="font-mono text-emerald-700">
                  UPI: {maskUpiId(settings.settlementUpi.upiId)}
                </p>
              )}
              {settings.settlementBank && (
                <p className="font-mono text-slate-600">
                  Bank: {settings.settlementBank.bankName} ·{' '}
                  {maskAccountNumber(settings.settlementBank.accountNumber)}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Update Settlement UPI ID
              </label>
              <input
                type="text"
                value={adminUpiInput}
                onChange={(e) => setAdminUpiInput(e.target.value)}
                placeholder="newadmin@ybl"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="space-y-2 pt-1 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-700">
                Update Settlement Bank
              </p>
              <input
                type="text"
                value={adminAccHolder}
                onChange={(e) => setAdminAccHolder(e.target.value)}
                placeholder="Account Holder Name"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:border-orange-500 focus:outline-none"
              />
              <input
                type="text"
                value={adminBankName}
                onChange={(e) => setAdminBankName(e.target.value)}
                placeholder="Bank Name"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:border-orange-500 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="password"
                  value={adminAccNum}
                  onChange={(e) => setAdminAccNum(e.target.value.replace(/\D/g, ''))}
                  placeholder="Account No."
                  className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono focus:border-orange-500 focus:outline-none"
                />
                <input
                  type="text"
                  maxLength={11}
                  value={adminIfsc}
                  onChange={(e) => setAdminIfsc(e.target.value.toUpperCase())}
                  placeholder="IFSC"
                  className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            {settingsMsg && (
              <p className="text-xs font-semibold text-emerald-700">
                {settingsMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-navy-900 hover:bg-orange-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Save Reseller &amp; Admin Settings
            </button>
          </form>
        </div>
      )}

      {/* TAB 5: Registered Resellers & Manufacturers */}
      {activeTab === 'partners' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-navy-900">
                Registered Resellers &amp; Manufacturers ({partners.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage partner Reseller IDs (selling Amazon/Flipkart/Meesho items) and Manufacturer IDs (listing factory-direct products).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {partners.map((partner) => {
              const listedCount = products.filter(
                (p) => p.seller_id === partner.id
              ).length;
              return (
                <div
                  key={partner.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md ${
                          partner.role === 'manufacturer'
                            ? 'bg-navy-900 text-white'
                            : 'bg-orange-500 text-white'
                        }`}
                      >
                        {partner.role === 'manufacturer' ? (
                          <Factory className="w-3 h-3" />
                        ) : (
                          <Users className="w-3 h-3" />
                        )}
                        <span>
                          {partner.role === 'manufacturer'
                            ? 'Manufacturer'
                            : 'Reseller'}
                        </span>
                      </span>
                      <span className="font-mono text-xs font-bold text-navy-900">
                        {partner.id}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-navy-900 truncate">
                      {partner.businessName}
                    </p>
                    <p className="text-xs text-slate-600">
                      Owner: {partner.fullName} · {partner.city} · Mobile:{' '}
                      {partner.mobile}
                    </p>
                    <p className="text-xs text-slate-500">
                      UPI: <span className="font-mono">{partner.upiId || 'Not linked'}</span>
                      {partner.gstOrBrand ? ` · GST/Brand: ${partner.gstOrBrand}` : ''}
                    </p>
                    <p className="text-xs font-semibold text-emerald-700">
                      {listedCount} active product(s) listed
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label={`Remove ${partner.id}`}
                    onClick={() => onDeletePartner(partner.id)}
                    className="w-8 h-8 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
