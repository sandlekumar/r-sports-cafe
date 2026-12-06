import { Helmet } from "react-helmet-async";

const LocalBusinessSchema = () => {
  const businessSchema = {
    "@context": "https://schema.org",
    "@type": ["CafeOrCoffeeShop", "Restaurant", "SportsActivityLocation"],

    name: "R SPORTS & CAFE",

    url: "https://rsportscafe.com",

    telephone: "+917358585151",

    address: {
      "@type": "PostalAddress",
      streetAddress: "Annammal College Opposite, Thiruchendur Road",
      addressLocality: "Thoothukudi",
      addressRegion: "Tamil Nadu",
      postalCode: "628003",
      addressCountry: "IN"
    },

    geo: {
      "@type": "GeoCoordinates",
      latitude: 8.7859027,
      longitude: 78.1408559
    },

    hasMap:
      "https://www.google.com/maps/place/R+SPORTS+%26+CAFE/@8.7912405,78.1450406,15z/data=!4m6!3m5!1s0x3b03ef5a831e4fcb:0x6d5a035b4757c634!8m2!3d8.7859027!4d78.1408559!16s%2Fg%2F11nhm7b7hs",

    priceRange: "₹400–₹1,600",

    servesCuisine: [
      "Cafe",
      "Continental",
      "Coffee",
      "Pizza",
      "Desserts",
      "Burgers",
      "Pasta"
    ],

    hasMenu: "https://rsportscafe.com/menu",
    acceptsReservations: "True",
    paymentAccepted: "Cash, Credit Card, UPI, Google Pay, PhonePe",
    currenciesAccepted: "INR",

    sameAs: [
      "https://book.playspots.in/venues/r-sports-cafe-tiruchendur-main-road-tuticorin"
    ],

    image: [
      "https://rsportscafe.com/r-sports-cafe-thoothukudi.jpg",
      "https://rsportscafe.com/og-image.png"
    ],

    description:
      "R Sports & Cafe in Thoothukudi combines a premier floodlit sports turf, artisanal cafe, specialty coffee, gourmet burgers, pizza, desserts and private event celebration space.",

    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday"
        ],
        opens: "11:00",
        closes: "22:00"
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Saturday",
        opens: "11:00",
        closes: "23:00"
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Sunday",
        opens: "09:30",
        closes: "23:00"
      }
    ]
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How can I book the sports turf at R Sports & Cafe in Thoothukudi?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "You can book your sports turf slot online through the Turf section on rsportscafe.com or via the PlaySpots app."
        }
      },
      {
        "@type": "Question",
        name: "Can I reserve a table in advance at R Sports & Cafe?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes, you can easily reserve a table online on our website at rsportscafe.com/book-table for dining, family outings, and friends get-togethers."
        }
      },
      {
        "@type": "Question",
        name: "What are the opening hours of R Sports & Cafe?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "We are open Monday to Friday from 11:00 AM to 10:00 PM, Saturday from 11:00 AM to 11:00 PM, and Sunday from 9:30 AM to 11:00 PM."
        }
      },
      {
        "@type": "Question",
        name: "Can we host birthday parties or private events at R Sports & Cafe?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes, R Sports & Cafe provides exclusive event hosting for birthdays, anniversaries, corporate gatherings, and private parties with customized food and arrangements."
        }
      }
    ]
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(businessSchema)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(faqSchema)}
      </script>
    </Helmet>
  );
};

export default LocalBusinessSchema;
