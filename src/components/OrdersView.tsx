import React from 'react';
import {
  CheckCircle2,
  MapPin,
  Package,
  Truck,
} from 'lucide-react';
import { ORDER_STATUS_STAGES, Order } from '../types';
import { formatINR } from '../utils/pricing';
import { ProductIllustration } from './ProductIllustration';

interface OrdersViewProps {
  orders: Order[];
  onExploreStore: () => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  onExploreStore,
}) => {
  const sortedOrders = [...orders].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return (
    <div className="space-y-6 pb-24 lg:pb-12">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-900">
            My Orders & Live Tracking
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track every stage from Order Placed to Doorstep Delivery.
          </p>
        </div>
        <button
          type="button"
          onClick={onExploreStore}
          className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-orange-500 text-white text-xs font-semibold transition-colors self-start sm:self-auto cursor-pointer"
        >
          Shop More Deals
        </button>
      </div>

      {sortedOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-navy-900 flex items-center justify-center mx-auto">
            <Package className="w-7 h-7" />
          </div>
          <h2 className="text-base font-bold text-navy-900">
            No orders placed yet
          </h2>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Your confirmed orders and real-time supplier dispatch status will appear here.
          </p>
          <button
            type="button"
            onClick={onExploreStore}
            className="px-5 py-2.5 rounded-xl bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 transition-colors cursor-pointer"
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {sortedOrders.map((order) => {
            const currentStageIndex = Math.max(
              0,
              ORDER_STATUS_STAGES.indexOf(order.status)
            );
            const orderDate = new Date(order.created_at).toLocaleDateString(
              'en-IN',
              {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              }
            );

            return (
              <article
                key={order.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                {/* Order Header */}
                <div className="px-5 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-navy-900">
                        #{order.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Placed {orderDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {order.payment_method === 'COD'
                          ? 'Cash on Delivery'
                          : 'Paid Online (UPI/Razorpay)'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-orange-600">
                      {order.status}
                    </span>
                    <span className="text-base font-extrabold text-navy-900 tabular-nums">
                      {formatINR(order.final_paid_amount)}
                    </span>
                  </div>
                </div>

                {/* 5-Stage Live Stepper */}
                <div className="px-5 py-5 border-b border-slate-100">
                  <div className="grid grid-cols-5 gap-2">
                    {ORDER_STATUS_STAGES.map((stage, idx) => {
                      const completed = idx <= currentStageIndex;
                      const isCurrent = idx === currentStageIndex;
                      return (
                        <div key={stage} className="flex flex-col items-center text-center">
                          <div className="relative flex items-center justify-center w-full mb-2">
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
                              className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                                completed
                                  ? 'bg-orange-500 border-orange-500 text-white'
                                  : 'bg-white border-slate-200 text-slate-400'
                              } ${isCurrent ? 'ring-4 ring-orange-500/20' : ''}`}
                            >
                              {completed ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                idx + 1
                              )}
                            </div>
                          </div>
                          <span
                            className={`text-[10px] sm:text-xs font-semibold leading-tight ${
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

                {/* Items & Address */}
                <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <div className="lg:col-span-2 space-y-3">
                    {order.items.map((item, index) => (
                      <div
                        key={`${item.productId}-${index}`}
                        className="flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                            <ProductIllustration
                              imageUrl={item.image_url}
                              title={item.title}
                              className="!p-1"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-navy-900 truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-500">
                              Qty: {item.quantity} · {item.app_discount_percent}% App Discount Applied
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-navy-900 tabular-nums shrink-0">
                          {formatINR(item.final_unit_price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 text-xs">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-navy-900">
                          {order.delivery_address.fullName} ({order.delivery_address.mobile})
                        </p>
                        <p className="text-slate-600 mt-0.5">
                          {order.delivery_address.street}, {order.delivery_address.city},{' '}
                          {order.delivery_address.state} - {order.delivery_address.pincode}
                        </p>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-emerald-700 font-semibold">
                      <span className="flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5" /> Free Delivery
                      </span>
                      <span>
                        Saved {formatINR(order.app_discount_amount)}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
