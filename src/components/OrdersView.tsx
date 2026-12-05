import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  List,
  MapPin,
  Package,
  Tag,
  Truck,
} from 'lucide-react';
import {
  ALL_CATEGORY_TABS,
  ORDER_STATUS_STAGES,
  Order,
  ProductCategory,
} from '../types';
import { calculateThanksCardsEarned, formatINR } from '../utils/pricing';
import { getCategoryPhoto } from '../utils/categoryPhotos';
import { ProductIllustration } from './ProductIllustration';
import { ThanksCardStackIcon } from './ThanksCardVisual';

interface OrdersViewProps {
  orders: Order[];
  onExploreStore: () => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  onExploreStore,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategory>('All');
  const [groupedMode, setGroupedMode] = useState(true);
  const [expandedOrderKeys, setExpandedOrderKeys] = useState<
    Record<string, boolean>
  >({});

  const toggleExpandOrder = (cardKey: string) => {
    setExpandedOrderKeys((prev) => ({
      ...prev,
      [cardKey]: !prev[cardKey],
    }));
  };

  const sortedOrders = useMemo(
    () =>
      [...orders].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      ),
    [orders]
  );

  // Count orders per category
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: sortedOrders.length };
    for (const order of sortedOrders) {
      const seenCats = new Set(order.items.map((item) => item.category));
      for (const cat of seenCats) {
        counts[cat] = (counts[cat] || 0) + 1;
      }
    }
    return counts;
  }, [sortedOrders]);

  const filteredOrders = useMemo(() => {
    if (selectedCategory === 'All') return sortedOrders;
    return sortedOrders.filter((order) =>
      order.items.some((item) => item.category === selectedCategory)
    );
  }, [sortedOrders, selectedCategory]);

  // Group items/orders by category when groupedMode is enabled
  const ordersByCategory = useMemo(() => {
    const groups = new Map<
      Exclude<ProductCategory, 'All'>,
      { order: Order; items: Order['items'] }[]
    >();

    for (const order of filteredOrders) {
      for (const item of order.items) {
        if (selectedCategory !== 'All' && item.category !== selectedCategory) {
          continue;
        }
        const list = groups.get(item.category) || [];
        const existingEntry = list.find((entry) => entry.order.id === order.id);
        if (existingEntry) {
          existingEntry.items.push(item);
        } else {
          list.push({ order, items: [item] });
        }
        groups.set(item.category, list);
      }
    }

    return Array.from(groups.entries());
  }, [filteredOrders, selectedCategory]);

  const renderOrderCard = (
    order: Order,
    visibleItems: Order['items'],
    categoryTag?: string
  ) => {
    const cardKey = `${order.id}-${categoryTag || 'all'}`;
    const isExpanded = Boolean(expandedOrderKeys[cardKey]);
    const currentStageIndex = Math.max(
      0,
      ORDER_STATUS_STAGES.indexOf(order.status)
    );
    const orderDate = new Date(order.created_at).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const primaryItem = visibleItems[0];
    const totalQty = visibleItems.reduce((sum, i) => sum + i.quantity, 0);
    const earnedCards = calculateThanksCardsEarned(order.final_paid_amount);

    return (
      <article
        key={cardKey}
        className="bg-white border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden w-full min-w-0 shadow-2xs"
      >
        {/* Compact Order Header */}
        <div className="px-3 py-2 sm:px-4 sm:py-3 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 min-w-0">
            <span className="font-mono font-bold text-navy-900">
              #{order.id}
            </span>
            <span aria-hidden="true">·</span>
            <span>{orderDate}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate font-semibold">
              {order.payment_method === 'COD' ? 'COD' : 'Online/UPI'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-700 text-[10px] sm:text-[11px] font-extrabold">
              {order.status}
            </span>
            <span className="text-sm sm:text-base font-extrabold text-navy-900 tabular-nums">
              {formatINR(order.final_paid_amount)}
            </span>
          </div>
        </div>

        {/* Compact Summary Row (Always Visible — Zero Long Scrolling) */}
        <div className="p-3 sm:p-4 flex items-center justify-between gap-3">
          {primaryItem ? (
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                <ProductIllustration
                  imageUrl={primaryItem.image_url}
                  title={primaryItem.title}
                  className="!p-1"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-bold text-navy-900 truncate">
                  {primaryItem.title}
                  {visibleItems.length > 1
                    ? ` (+${visibleItems.length - 1} more)`
                    : ''}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Qty {totalQty} · Deliver to {order.delivery_address.city} ({order.delivery_address.pincode})
                  {earnedCards > 0 ? ` · +${earnedCards} Cards` : ''}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-600">
              Order #{order.id} · {order.delivery_address.city}
            </div>
          )}

          <button
            type="button"
            onClick={() => toggleExpandOrder(cardKey)}
            aria-expanded={isExpanded}
            className={`px-3 h-8 rounded-xl text-[11px] font-extrabold flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
              isExpanded
                ? 'bg-navy-900 text-white'
                : 'bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-500 hover:text-white'
            }`}
          >
            <span>{isExpanded ? 'See Less' : 'See More'}</span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Expanded Full Details (Only shown after clicking See More) */}
        {isExpanded && (
          <div className="border-t border-slate-200 bg-slate-50/40">
            {/* 5-Stage Live Stepper */}
            <div className="px-2.5 py-3 sm:px-5 sm:py-4 border-b border-slate-200 bg-white">
              <div className="grid grid-cols-5 gap-1 sm:gap-2">
                {ORDER_STATUS_STAGES.map((stage, idx) => {
                  const completed = idx <= currentStageIndex;
                  const isCurrent = idx === currentStageIndex;
                  return (
                    <div
                      key={stage}
                      className="flex flex-col items-center text-center min-w-0"
                    >
                      <div className="relative flex items-center justify-center w-full mb-1.5">
                        {idx > 0 && (
                          <div
                            className={`absolute right-1/2 left-0 top-1/2 -translate-y-1/2 h-0.5 ${
                              idx <= currentStageIndex
                                ? 'bg-orange-500'
                                : 'bg-slate-200'
                            }`}
                          />
                        )}
                        {idx < ORDER_STATUS_STAGES.length - 1 && (
                          <div
                            className={`absolute left-1/2 right-0 top-1/2 -translate-y-1/2 h-0.5 ${
                              idx < currentStageIndex
                                ? 'bg-orange-500'
                                : 'bg-slate-200'
                            }`}
                          />
                        )}
                        <div
                          className={`relative z-10 w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[10px] font-bold border-2 transition-colors ${
                            completed
                              ? 'bg-orange-500 border-orange-500 text-white'
                              : 'bg-white border-slate-200 text-slate-400'
                          } ${isCurrent ? 'ring-2 sm:ring-4 ring-orange-500/20' : ''}`}
                        >
                          {completed ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            idx + 1
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-[9px] sm:text-xs font-semibold leading-tight break-words max-w-full ${
                          completed ? 'text-navy-900' : 'text-slate-400'
                        }`}
                      >
                        {stage}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Full Item Breakdown + Address */}
            <div className="p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-5">
              <div className="lg:col-span-2 space-y-2.5 min-w-0">
                {visibleItems.map((item, index) => (
                  <div
                    key={`${item.productId}-${index}`}
                    className="flex items-center justify-between gap-2.5 min-w-0 bg-white p-2.5 rounded-xl border border-slate-200/80"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                        <ProductIllustration
                          imageUrl={item.image_url}
                          title={item.title}
                          className="!p-1"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-navy-900 truncate">
                          {item.title}
                        </p>
                        <p className="text-[10px] sm:text-xs text-slate-500 truncate">
                          <span className="font-semibold text-orange-600">
                            {item.category}
                          </span>{' '}
                          · Qty {item.quantity}
                          {item.selectedSize ? ` · Size: ${item.selectedSize}` : ''}
                          {item.selectedColor ? ` · ${item.selectedColor}` : ''} ·{' '}
                          {item.app_discount_percent}% OFF
                        </p>
                      </div>
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-navy-900 tabular-nums shrink-0">
                      {formatINR(item.final_unit_price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2 text-[11px] sm:text-xs min-w-0">
                <div className="flex items-start gap-2 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-bold text-navy-900 truncate">
                      {order.delivery_address.fullName} (
                      {order.delivery_address.mobile})
                    </p>
                    <p className="text-slate-600 mt-0.5 break-words">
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
                      {order.delivery_address.state} -{' '}
                      {order.delivery_address.pincode}
                    </p>
                  </div>
                </div>
                <div className="pt-1.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-1.5 text-emerald-700 font-semibold">
                  <span className="flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 shrink-0" />
                    {order.return_policy === 'WRONG_DEFECTED_ONLY'
                      ? 'Wrong/Defected Only (-3% Extra)'
                      : '7 Days Easy Return'}
                  </span>
                  <span className="tabular-nums">
                    Saved{' '}
                    {formatINR(
                      order.app_discount_amount +
                        (order.extra_policy_discount_amount || 0)
                    )}
                  </span>
                </div>
                {earnedCards > 0 && (
                  <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-[11px] font-extrabold text-emerald-800">
                    <span className="flex items-center gap-1">
                      <ThanksCardStackIcon className="w-5 h-4 shrink-0" />
                      Thanks Cards
                    </span>
                    <span>+{earnedCards} Cards</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-3 sm:space-y-5 pb-20 lg:pb-12 w-full min-w-0">
      {/* Header + View Switch */}
      <div className="bg-white border border-slate-200 rounded-xl sm:rounded-2xl p-3 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-bold text-navy-900 truncate">
              My Orders (Category-Wise)
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Tap &ldquo;See More&rdquo; on any order to inspect live tracking, address &amp; items.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setGroupedMode(true)}
                className={`px-2 py-1 rounded-md text-[10px] sm:text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                  groupedMode
                    ? 'bg-orange-500 text-white'
                    : 'text-slate-600'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>By Category</span>
              </button>
              <button
                type="button"
                onClick={() => setGroupedMode(false)}
                className={`px-2 py-1 rounded-md text-[10px] sm:text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                  !groupedMode
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600'
                }`}
              >
                <List className="w-3 h-3" />
                <span>All Orders</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onExploreStore}
              className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-orange-500 text-white text-[11px] font-semibold transition-colors cursor-pointer"
            >
              Shop
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {ALL_CATEGORY_TABS.map((cat) => {
            const count = categoryCounts[cat] || 0;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`pl-1 pr-2.5 py-1 rounded-full text-[10px] sm:text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-navy-900 text-white'
                    : count > 0
                    ? 'bg-orange-50 text-orange-800 border border-orange-200 hover:bg-orange-100'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <img
                  src={getCategoryPhoto(cat)}
                  alt={cat}
                  loading="eager"
                  className="w-5 h-5 rounded-full object-cover object-top border border-white/80 shrink-0"
                />
                <span>
                  {cat}
                  {count > 0 ? ` (${count})` : ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-navy-900 flex items-center justify-center mx-auto">
            <Package className="w-6 h-6" />
          </div>
          <h2 className="text-sm font-bold text-navy-900">
            No orders in {selectedCategory}
          </h2>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Orders placed in this category will automatically appear grouped here.
          </p>
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className="px-4 py-2 rounded-lg bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 transition-colors cursor-pointer"
          >
            View All Orders
          </button>
        </div>
      ) : groupedMode ? (
        <div className="space-y-4">
          {ordersByCategory.map(([cat, entries]) => (
            <section
              key={cat}
              className="space-y-2.5 bg-slate-100/70 border border-slate-200 rounded-xl p-2.5 sm:p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-extrabold text-navy-900 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                  <span>{cat} Orders</span>
                </h2>
                <span className="text-[10px] sm:text-xs font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-md">
                  {entries.length} {entries.length === 1 ? 'order' : 'orders'}
                </span>
              </div>
              <div className="space-y-2.5">
                {entries.map(({ order, items }) =>
                  renderOrderCard(order, items, cat)
                )}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => renderOrderCard(order, order.items))}
        </div>
      )}
    </div>
  );
};
