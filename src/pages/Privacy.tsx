import { LegalDocumentLayout } from "@/components/legal/LegalDocumentLayout";
import { SITE_NAME } from "@/lib/brand";
import SEO from "@/components/SEO";

export default function Privacy() {
  return (
    <>
      <SEO title={`Privacy Policy — ${SITE_NAME}`} description={`Privacy Policy for ${SITE_NAME}.`} />
      <LegalDocumentLayout title="Privacy Policy">
        <p>
          {SITE_NAME} respects your privacy. This policy describes what information we collect when you
          use our website and mobile experiences, and how we use it to operate the marketplace.
        </p>
        <p>
          We collect account details (such as name, email, phone number, professional credentials, and
          hospital information), usage data to improve the product, and information you submit when
          applying to shifts or posting openings.
        </p>
        <p>
          We use this information to verify users, match professionals with facilities, communicate about
          shifts and applications, prevent fraud, and improve platform reliability. We do not sell your
          personal data.
        </p>
        <p>
          You may request access, correction, or deletion of your data by contacting us. We retain
          information as needed to provide the service and meet legal obligations.
        </p>
      </LegalDocumentLayout>
    </>
  );
}
