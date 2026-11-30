import type { Metadata } from "next";
import VIPUpsellPage from "./VIPUpsellPage";

export const metadata: Metadata = {
  title: "VIP Upgrade | The Ultimate Life & Business Reset",
  description:
    "Upgrade to VIP for the January 6th and 7th VIP rooms and FBF Vault recordings for The Ultimate Life & Business Reset.",
  alternates: {
    canonical: "https://www.kingdomintel.com/vip",
  },
  openGraph: {
    title: "VIP Mastermind | The Ultimate Life & Business Reset",
    description:
      "Exclusive VIP access with Larry and Staci Wallace for The Ultimate Life & Business Reset.",
    url: "https://www.kingdomintel.com/vip",
    type: "website",
    images: [
      {
        url: "https://www.kingdomintel.com/images/vip-mastermind-og.jpg",
        width: 1620,
        height: 1620,
        alt: "VIP Mastermind Exclusive Access with Staci and Larry Wallace",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "VIP Mastermind | The Ultimate Life & Business Reset",
    description:
      "Exclusive VIP access with Larry and Staci Wallace for The Ultimate Life & Business Reset.",
    images: ["https://www.kingdomintel.com/images/vip-mastermind-og.jpg"],
  },
};

export default function VIPPage() {
  return <VIPUpsellPage />;
}
