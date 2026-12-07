import type { Testeintraege } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { usePermissions } from '@/lib/permissions';

export interface TesteintraegeDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Testeintraege;
}

export function TesteintraegeDetails({
  record,
}: TesteintraegeDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('testeintraege', 'titel')} value={record.fields.titel} format="text" />
        <RecordField label={fieldLabel('testeintraege', 'beschreibung')} value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('testeintraege', 'kategorie')} value={record.fields.kategorie} format="pill" />
        <RecordField label={fieldLabel('testeintraege', 'prioritaet')} value={record.fields.prioritaet} format="pill" />
        <RecordField label={fieldLabel('testeintraege', 'status')} value={record.fields.status} format="pill" />
        <RecordField label={fieldLabel('testeintraege', 'termin')} value={record.fields.termin} format="datetime" />
        <RecordField label={fieldLabel('testeintraege', 'tester_vorname')} value={record.fields.tester_vorname} format="text" />
        <RecordField label={fieldLabel('testeintraege', 'tester_nachname')} value={record.fields.tester_nachname} format="text" />
        <RecordField label={fieldLabel('testeintraege', 'tester_email')} value={record.fields.tester_email} format="email" />
        <RecordField label={fieldLabel('testeintraege', 'ergebnis')} value={record.fields.ergebnis} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('testeintraege', 'wiederholung_noetig')} value={record.fields.wiederholung_noetig} format="bool" />
        <RecordField label={fieldLabel('testeintraege', 'anhang')} className="md:col-span-2">
          {record.fields.anhang ? (
            <MediaThumbnail src={record.fields.anhang as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
      </RecordSection>

      <RecordAttachments appId={APP_IDS.TESTEINTRAEGE} recordId={record.record_id} readOnly={!perms.canWrite('testeintraege')} />
    </>
  );
}
