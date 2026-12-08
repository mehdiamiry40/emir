import ServicePage, { serviceMetadata } from "../service-page";

export const metadata = serviceMetadata("web");

export default function WebDesignDevelopmentPage() {
  return <ServicePage serviceKey="web" />;
}
