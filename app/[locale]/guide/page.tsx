import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { CheckIcon } from '@/components/icons';

const CONTENT = {
  en: {
    intro:
      'Since May 2024, renting in Ethiopian cities is governed by the Rent Control and Administration Proclamation No. 1320/2024. These are the rules every renter and landlord should know:',
    sections: [
      {
        title: 'Advance payment: 2 months maximum',
        body: 'A landlord may not ask for more than two months of rent in advance. The old habit of demanding 3–6 months up front is now illegal (Article 12).',
      },
      {
        title: 'The contract must be written and registered',
        body: 'Rental contracts must be written, authenticated, and registered with the local Regulatory Body within 30 days of signing. An unregistered contract has no legal effect, and penalties can reach three months of rent (Article 4).',
      },
      {
        title: 'Rent is paid through banks — never cash',
        body: 'Rent must be paid through a bank or a legal electronic payment system (Telebirr, CBE Birr and similar). Cash payments are prohibited, and both sides must keep payment records (Article 13). Off-book side payments strip you of legal protection — avoid them.',
      },
      {
        title: 'Contracts run at least 2 years',
        body: 'A rental contract has a minimum duration of two years. Evicting a tenant or raising the rent before the contract ends is prohibited (Article 6).',
      },
      {
        title: 'Rent increases are capped',
        body: 'Landlords may only raise rent by the rate the Regulatory Body announces each year on June 1 (Article 8). Newly built homes are exempt from price caps for their first four years (Article 10).',
      },
    ],
    disclaimer:
      'This is a plain-language summary, not legal advice. For disputes, contact your wereda rent regulatory office.',
  },
  am: {
    intro:
      'ከግንቦት 2016 ጀምሮ በኢትዮጵያ ከተሞች የቤት ኪራይ በአዋጅ ቁጥር 1320/2016 (የመኖሪያ ቤት ኪራይ ቁጥጥርና አስተዳደር አዋጅ) ይመራል። እያንዳንዱ ተከራይና አከራይ ማወቅ ያለበት ሕጎች እነዚህ ናቸው፦',
    sections: [
      {
        title: 'ቅድመ ክፍያ፦ ቢበዛ 2 ወር',
        body: 'አከራይ ከሁለት ወር ኪራይ በላይ ቅድመ ክፍያ መጠየቅ አይችልም። የቀድሞው የ3–6 ወር ቅድመ ክፍያ ልማድ አሁን ሕገ-ወጥ ነው (አንቀጽ 12)።',
      },
      {
        title: 'ውሉ በጽሑፍ ተደርጎ መመዝገብ አለበት',
        body: 'የኪራይ ውል በጽሑፍ ተደርጎ፣ ተረጋግጦ፣ ከተፈረመ በ30 ቀናት ውስጥ በአካባቢው ተቆጣጣሪ አካል መመዝገብ አለበት። ያልተመዘገበ ውል ሕጋዊ ውጤት የለውም፤ ቅጣቱ እስከ ሦስት ወር ኪራይ ሊደርስ ይችላል (አንቀጽ 4)።',
      },
      {
        title: 'ኪራይ በባንክ ይከፈላል — በጥሬ ገንዘብ በፍጹም',
        body: 'ኪራይ በባንክ ወይም በሕጋዊ የኤሌክትሮኒክ ክፍያ ሥርዓት (ቴሌብር፣ ሲቢኢ ብር እና መሰል) መከፈል አለበት። የጥሬ ገንዘብ ክፍያ የተከለከለ ነው፤ ሁለቱም ወገኖች የክፍያ ማስረጃ መያዝ አለባቸው (አንቀጽ 13)። ከመዝገብ ውጭ የሚደረግ ተጨማሪ ክፍያ ሕጋዊ ጥበቃዎን ያሳጣል — ይራቁት።',
      },
      {
        title: 'ውል ቢያንስ ለ2 ዓመት ይቆያል',
        body: 'የኪራይ ውል ዝቅተኛ ቆይታ ሁለት ዓመት ነው። ውሉ ከማብቃቱ በፊት ተከራይን ማስወጣት ወይም ኪራይ መጨመር የተከለከለ ነው (አንቀጽ 6)።',
      },
      {
        title: 'የኪራይ ጭማሪ ገደብ አለው',
        body: 'አከራዮች ኪራይ መጨመር የሚችሉት ተቆጣጣሪው አካል በየዓመቱ ግንቦት ላይ በሚያሳውቀው መጠን ብቻ ነው (አንቀጽ 8)። አዲስ የተገነቡ ቤቶች ለመጀመሪያዎቹ አራት ዓመታት ከዋጋ ገደብ ነጻ ናቸው (አንቀጽ 10)።',
      },
    ],
    disclaimer:
      'ይህ ቀለል ያለ ማጠቃለያ እንጂ የሕግ ምክር አይደለም። ለክርክር የወረዳዎን የኪራይ ተቆጣጣሪ ጽሕፈት ቤት ያነጋግሩ።',
  },
};

export default async function GuidePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('guide');
  const c = CONTENT[locale === 'am' ? 'am' : 'en'];

  return (
    <div className="mx-auto max-w-md py-4">
      <h1 className="text-xl font-extrabold">{t('title')}</h1>
      <p className="pt-3 text-[15px] leading-relaxed text-ink-soft">{c.intro}</p>

      <div className="space-y-3 pt-4">
        {c.sections.map((s) => (
          <section key={s.title} className="rounded-card border border-line bg-card p-4">
            <h2 className="flex items-start gap-2 font-bold">
              <CheckIcon width={18} height={18} className="mt-1 flex-none text-brand-600" />
              {s.title}
            </h2>
            <p className="pt-1.5 text-sm leading-relaxed text-ink-soft">{s.body}</p>
          </section>
        ))}
      </div>

      <Link
        href="/guide/lease"
        className="mt-5 block rounded-full bg-brand-600 py-3 text-center font-semibold text-white"
      >
        {t('leaseTemplate')}
      </Link>

      <p className="pt-5 text-xs leading-relaxed text-ink-soft">{c.disclaimer}</p>
    </div>
  );
}
