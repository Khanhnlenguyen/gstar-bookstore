import { and, desc, eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import { CheckoutForm } from '@/components/checkout-form';
import { PageTitle } from '@/components/ui';
import { getUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { addresses } from '@/lib/db/schema';
import { availableMethods } from '@/lib/payments';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Thanh toán', robots: { index: false } };

export default async function CheckoutPage() {
  const user = await getUser();
  const saved = user ? await (await getDb()).select().from(addresses).where(and(eq(addresses.userId, user.id))).orderBy(desc(addresses.isDefault), addresses.id) : [];
  return (
    <div className="wrap pt-12">
      <PageTitle>Thanh toán</PageTitle>
      <CheckoutForm user={user && { name: user.name, email: user.email, phone: user.phone }} addresses={saved} methods={availableMethods()} giftFee={(await getSettings()).giftFee} />
    </div>
  );
}
