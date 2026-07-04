import { LegalDocumentLayout } from "@/components/legal/LegalDocumentLayout";
import { SITE_NAME } from "@/lib/brand";
import SEO from "@/components/SEO";

export default function Terms() {
  return (
    <>
      <SEO title={`Terms of Service — ${SITE_NAME}`} description={`Terms of Service for ${SITE_NAME}.`} />
      <LegalDocumentLayout title="Terms of Service">
        <p>
          These Terms of Service govern your use of {SITE_NAME}, a marketplace that connects healthcare
          professionals with hospitals and clinics for shift-based work in India.
        </p>
        <p>
          By creating an account or using the platform, you agree to provide accurate profile and
          verification information, use the service only for lawful healthcare staffing purposes, and
          comply with applicable medical council, hospital, and employment regulations.
        </p>
        <p>
          {SITE_NAME} facilitates introductions between parties; shift terms, compensation, and clinical
          responsibilities are agreed directly between the professional and the facility unless otherwise
          stated on a listing.
        </p>
        <p>
          We may update these terms from time to time. Continued use of the platform after changes are
          posted constitutes acceptance of the revised terms.
        </p>
      </LegalDocumentLayout>
    </>
  );
}
