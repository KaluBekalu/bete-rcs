import { getTranslations, setRequestLocale } from 'next-intl/server';

const T = {
  en: {
    title: 'Residential Lease Agreement',
    subtitle: 'Compliant with Proclamation No. 1320/2024',
    parties: '1. Parties',
    landlord: 'Landlord (name, ID no., phone):',
    tenant: 'Tenant (name, ID no., phone):',
    property: '2. The Home',
    address: 'Address (sub-city, wereda, house no.):',
    type: 'Type and rooms:',
    terms: '3. Terms',
    rent: 'Monthly rent (ETB, in figures and words):',
    advance: 'Advance payment (maximum two months by law):',
    duration: 'Duration (minimum two years by law), start and end date:',
    payment:
      '4. Payment. Rent is paid through bank or legal electronic payment only (cash is prohibited by law). Account / wallet:',
    increase:
      '5. Rent increase. Rent may only increase per the annual rate announced by the Regulatory Body. Mid-contract increases and evictions are prohibited.',
    registration:
      '6. Registration. This contract shall be authenticated and registered with the Regulatory Body within 30 days of signature. An unregistered contract has no legal effect.',
    signatures: '7. Signatures',
    landlordSig: 'Landlord signature, date:',
    tenantSig: 'Tenant signature, date:',
    witness: 'Witnesses (two, name and signature):',
    print: 'Print / Save as PDF',
  },
  am: {
    title: 'የመኖሪያ ቤት ኪራይ ውል',
    subtitle: 'በአዋጅ ቁጥር 1320/2016 መሠረት',
    parties: '1. ተዋዋይ ወገኖች',
    landlord: 'አከራይ (ስም፣ መታወቂያ ቁጥር፣ ስልክ)፦',
    tenant: 'ተከራይ (ስም፣ መታወቂያ ቁጥር፣ ስልክ)፦',
    property: '2. ቤቱ',
    address: 'አድራሻ (ክፍለ ከተማ፣ ወረዳ፣ የቤት ቁጥር)፦',
    type: 'ዓይነትና ክፍሎች፦',
    terms: '3. ውሉ',
    rent: 'ወርሃዊ ኪራይ (በብር፣ በአኃዝና በፊደል)፦',
    advance: 'ቅድመ ክፍያ (በሕግ ቢበዛ ሁለት ወር)፦',
    duration: 'ቆይታ (በሕግ ቢያንስ ሁለት ዓመት)፣ መጀመሪያና መጨረሻ ቀን፦',
    payment:
      '4. ክፍያ። ኪራይ በባንክ ወይም በሕጋዊ የኤሌክትሮኒክ ክፍያ ብቻ ይከፈላል (ጥሬ ገንዘብ በሕግ የተከለከለ ነው)። አካውንት / ዋሌት፦',
    increase:
      '5. የኪራይ ጭማሪ። ኪራይ ሊጨምር የሚችለው ተቆጣጣሪው አካል በየዓመቱ በሚያሳውቀው መጠን ብቻ ነው። በውል መካከል ጭማሪና ማስወጣት የተከለከለ ነው።',
    registration:
      '6. ምዝገባ። ይህ ውል ከተፈረመ በ30 ቀናት ውስጥ በተቆጣጣሪው አካል ተረጋግጦ ይመዘገባል። ያልተመዘገበ ውል ሕጋዊ ውጤት የለውም።',
    signatures: '7. ፊርማዎች',
    landlordSig: 'የአከራይ ፊርማ፣ ቀን፦',
    tenantSig: 'የተከራይ ፊርማ፣ ቀን፦',
    witness: 'ምስክሮች (ሁለት፣ ስምና ፊርማ)፦',
    print: 'አትም / እንደ PDF አስቀምጥ',
  },
};

function Line() {
  return <div className="mt-6 border-b border-ink/40" />;
}

export default async function LeasePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('guide');
  const c = T[locale === 'am' ? 'am' : 'en'];

  return (
    <div className="mx-auto max-w-md py-6 print:max-w-none">
      <div className="print:hidden">
        <p className="pb-4 text-xs text-ink-soft">{t('printHint')}</p>
      </div>

      <div className="rounded-card border border-line bg-card p-6 print:border-0">
        <h1 className="text-center text-lg font-extrabold">{c.title}</h1>
        <p className="pb-4 text-center text-xs text-ink-soft">{c.subtitle}</p>

        <h2 className="pt-4 text-sm font-bold">{c.parties}</h2>
        <p className="pt-3 text-sm">{c.landlord}</p>
        <Line />
        <p className="pt-4 text-sm">{c.tenant}</p>
        <Line />

        <h2 className="pt-6 text-sm font-bold">{c.property}</h2>
        <p className="pt-3 text-sm">{c.address}</p>
        <Line />
        <p className="pt-4 text-sm">{c.type}</p>
        <Line />

        <h2 className="pt-6 text-sm font-bold">{c.terms}</h2>
        <p className="pt-3 text-sm">{c.rent}</p>
        <Line />
        <p className="pt-4 text-sm">{c.advance}</p>
        <Line />
        <p className="pt-4 text-sm">{c.duration}</p>
        <Line />

        <p className="pt-6 text-sm leading-relaxed">{c.payment}</p>
        <Line />
        <p className="pt-6 text-sm leading-relaxed">{c.increase}</p>
        <p className="pt-4 text-sm leading-relaxed">{c.registration}</p>

        <h2 className="pt-6 text-sm font-bold">{c.signatures}</h2>
        <p className="pt-3 text-sm">{c.landlordSig}</p>
        <Line />
        <p className="pt-4 text-sm">{c.tenantSig}</p>
        <Line />
        <p className="pt-4 text-sm">{c.witness}</p>
        <Line />
        <Line />
      </div>
    </div>
  );
}
