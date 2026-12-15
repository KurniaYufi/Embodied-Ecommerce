/** Starting texts of the information pages, supplied by the shop. They can be changed on the admin Website page. */

const bullets = (...lines: string[]) => lines.map((text) => `- ${text}`).join("\n");

const photos = (name: string) => ({
  headerDesktop: `/images/info/${name}-desktop.jpg`,
  headerMobile: `/images/info/${name}-mobile.jpg`,
});

const EMAIL = "cs.embodied@gmail.com";
const GREETING = "Dear valued customers,";
const SIGN_OFF = "With love,\nEMBODIED ♡";

export const SHIPPING_PAGE = {
  ...photos("shipping"),
  greeting: GREETING,
  intro:
    "At Embodied, we strive to make sure your orders reach you safely and smoothly. Please take a moment to review our shipping information before placing your order.",
  sections: [
    {
      title: "Order Processing",
      body: bullets(
        "Orders are generally processed and dispatched within 5 working days after payment has been received.",
        "Orders are not processed or dispatched on weekends and public holidays.",
        "Once your order has been shipped, you will receive a tracking number to monitor your parcel.",
      ),
    },
    {
      title: "Shipping & Delivery",
      body: bullets(
        "We offer domestic and international shipping to selected destinations.",
        "All orders are shipped through our selected courier partners.",
        "Delivery is carried out on working days, and delivery times may vary depending on the destination and courier service.",
        "Please ensure that your shipping address and contact details are accurate before completing your purchase.",
      ),
    },
    {
      title: "Shipping Fees",
      body: bullets(
        "Shipping fees are calculated based on the destination, courier service, and total weight of your order.",
        "Each order is packed with care to ensure your items arrive in good condition.",
        "We recommend combining your items into one order, as separate orders cannot be combined once placed. Shipping fees will apply to each individual order.",
      ),
    },
    {
      title: "International Shipping & Customs",
      body: bullets(
        "International shipping is available to selected destinations.",
        "Any applicable customs duties, import taxes, or additional charges imposed by the destination country are the responsibility of the customer.",
        "These charges vary depending on the customs regulations of the recipient's country.",
      ),
    },
    {
      title: "Delays & Delivery Issues",
      body: bullets(
        "Embodied is not responsible for delays caused by courier services, customs clearance, or circumstances beyond our control.",
        "Once an order has been handed over to the courier, delivery is managed by the respective shipping provider.",
      ),
    },
    {
      title: "Contact Us",
      body: `For international shipping inquiries or any questions regarding your order, please contact us at:\n\n${EMAIL}`,
    },
  ],
  closing: "Thank you for shopping with Embodied. We appreciate your trust and support.",
  signOff: SIGN_OFF,
};

export const TERMS_PAGE = {
  ...photos("terms"),
  greeting: GREETING,
  intro:
    "Thank you for choosing Embodied. Before placing an order, we kindly ask you to read through our Terms & Conditions to ensure a smooth and pleasant shopping experience.",
  sections: [
    {
      title: "Orders & Payments",
      body: bullets(
        "Please ensure all order details, including size, colour, quantity, and shipping information, are correct before completing your purchase.",
        "Orders will only be processed once payment has been successfully received.",
        "Once an order has been confirmed, cancellations or changes may not be accommodated.",
      ),
    },
    {
      title: "Product Information",
      body: bullets(
        "Product colours may vary slightly due to lighting and screen settings.",
        "As our pieces feature detailed embroidery, slight variations in embroidery placement and patterns are expected. Each piece is uniquely crafted.",
        "These natural variations are not considered defects.",
      ),
    },
    {
      title: "Sizing & Measurements",
      body: bullets(
        "Please refer to our size guide before placing your order.",
        "We recommend checking your measurements carefully to ensure the best fit.",
        "Embodied is not responsible for sizing issues resulting from incorrect size selection.",
      ),
    },
    {
      title: "Shipping & Delivery",
      body: bullets(
        "Orders are processed within the estimated timeframe stated in our Shipping Information.",
        "Delivery times may vary depending on the courier and destination.",
        "Once the parcel has been handed over to the courier, delivery delays are beyond our direct control.",
      ),
    },
    {
      title: "Returns & Exchanges",
      body: bullets(
        "All purchases are final.",
        "Returns and refunds are not accepted, except where applicable under our Return & Exchange Policy.",
        "Exchanges for damaged or incorrect items are subject to our Return & Exchange Policy, including the mandatory unboxing video requirement.",
      ),
    },
    {
      title: "Customer Responsibility",
      body: bullets(
        "Customers are responsible for providing accurate shipping details and contact information.",
        "Please ensure someone is available to receive the parcel upon delivery.",
        "Any additional shipping costs resulting from incorrect delivery information may be borne by the customer.",
      ),
    },
    {
      title: "Intellectual Property",
      body: "All designs, photographs, branding, and content published by Embodied are the intellectual property of the brand. Any unauthorised reproduction, distribution, or commercial use is strictly prohibited.",
    },
    {
      title: "Policy Updates",
      body: "Embodied reserves the right to update or modify these Terms & Conditions at any time without prior notice. Any changes will be reflected on our official website.",
    },
    {
      title: "Contact Us",
      body: `For any questions, concerns, or assistance regarding your order, please contact us at:\n\n${EMAIL}`,
    },
  ],
  closing:
    "By placing an order with Embodied, you acknowledge that you have read, understood, and agreed to the Terms & Conditions stated above.\n\nThank you for your understanding and continuous support.",
  signOff: SIGN_OFF,
};

/** Only repeats what the Terms & Conditions say; the shop has not supplied its full return policy yet. */
export const RETURNS_PAGE = {
  ...photos("returns"),
  greeting: GREETING,
  intro: "Please read our Return & Exchange Policy before placing your order.",
  sections: [
    {
      title: "Returns & Refunds",
      body: bullets("All purchases are final.", "Returns and refunds are not accepted, except where applicable under this policy."),
    },
    {
      title: "Damaged or Incorrect Items",
      body: bullets(
        "Exchanges are available for damaged or incorrect items.",
        "An unboxing video is required for every exchange request, so please record one when you open your parcel.",
        "Slight variations in embroidery placement and patterns are natural and not considered defects.",
      ),
    },
    {
      title: "Sizing",
      body: bullets(
        "Please refer to our size guide before placing your order.",
        "Embodied is not responsible for sizing issues resulting from incorrect size selection.",
      ),
    },
    {
      title: "Contact Us",
      body: `To request an exchange, please send your order number and unboxing video to:\n\n${EMAIL}`,
    },
  ],
  closing: "Thank you for your understanding and continuous support.",
  signOff: SIGN_OFF,
};

export const FIND_US_PAGE = {
  ...photos("find-us"),
  intro: "Shop our pieces here on our website, or get in touch with us.",
  email: EMAIL,
  whatsapp: "",
  instagram: "",
  tiktok: "",
  address: "",
  mapsUrl: "",
};
