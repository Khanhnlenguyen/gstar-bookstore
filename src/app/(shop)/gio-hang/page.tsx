import type { Metadata } from 'next';
import { CartView } from '@/components/cart-view';
import { PageTitle } from '@/components/ui';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Giỏ hàng', robots: { index: false } };

export default async function CartPage() {
  const { shippingFee, freeShippingFrom, giftFee } = await getSettings();
  return <div className="wrap pt-10"><PageTitle>Giỏ hàng</PageTitle><CartView shippingFee={shippingFee} freeShippingFrom={freeShippingFrom} giftFee={giftFee} /></div>;
}
