import ServicePage, { serviceMetadata } from "../service-page";

export const metadata = serviceMetadata("seo");

export default function SeoPage() {
  return <ServicePage serviceKey="seo" />;
}
