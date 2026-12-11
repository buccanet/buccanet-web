import { BrandMark } from '@/components/BrandMark';
import { DesignerCredit } from '@/components/DesignerCredit';
import { LegalLinks } from '@/components/LegalLinks';

import { NameForm } from '../components/NameForm';
import { onboardingStrings as t } from '../constants/strings';

export const WelcomePage = ({ reason }: { reason?: string }) => (
  <main className="grid min-h-full place-items-center p-6">
    <div className="w-full max-w-md space-y-8">
      <header className="space-y-3">
        <p className="flex items-center gap-2 font-mono text-label text-accent-fg">
          <BrandMark size={24} />
          buccanet
        </p>
        <h1 className="text-display font-semibold">{t.headline}</h1>
        <p className="text-muted">{reason ?? t.intro}</p>
      </header>
      <NameForm />
      <footer className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <LegalLinks />
        <DesignerCredit />
      </footer>
    </div>
  </main>
);
