import ServicePage, { serviceMetadata } from "../service-page";

export const metadata = serviceMetadata("ads");

export default function AdvertisingPage() {
  return <ServicePage serviceKey="ads" />;
}
