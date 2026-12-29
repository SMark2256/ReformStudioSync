import React from 'react';
import { Alert, Card, CardContent } from '@/shared/ui';
import { PRIVACY_NOTICE, PRIVACY_NOTICE_IS_DRAFT } from '../model/privacyNotice';
import { PublicLayout } from './PublicLayout';

/** Adatkezelési tájékoztató az online foglaláshoz (`/adatkezeles`): belépés nélkül olvasható. */
export const PrivacyNoticePage: React.FC = () => (
  <PublicLayout title="Adatkezelési tájékoztató">
    {PRIVACY_NOTICE_IS_DRAFT && <Alert>Tervezet: a végleges szöveg jogi ellenőrzés alatt áll.</Alert>}
    <Card>
      <CardContent className="space-y-6">
        {PRIVACY_NOTICE.map((section) => (
          <section key={section.title} className="space-y-2 text-sm leading-6 text-foreground">
            <h2 className="text-[15px] font-semibold">{section.title}</h2>
            {section.items && (
              <ul className="list-disc space-y-1 pl-5">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            {section.paragraphs?.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>
        ))}
      </CardContent>
    </Card>
  </PublicLayout>
);
