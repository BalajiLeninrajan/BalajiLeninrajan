export interface Job {
  company: string;
  role: string;
  dates: string;
  summary: string;
}

/** The Experience rows, in the order they show. */
export const jobs: Job[] = [
  {
    company: "Finta",
    role: "Software Engineering Intern",
    dates: "May – Aug 2026",
    summary:
      "Built Finta Forecasting, a Google Sheets-style financial planning tool with real-time multiplayer.",
  },
  {
    company: "Shopify",
    role: "Production Engineering Intern",
    dates: "Sep – Dec 2025",
    summary:
      "Built Shopify's new edge SSL stack in Rails and Terraform and migrated more than ten services onto it.",
  },
  {
    company: "Shopify",
    role: "Software Engineering Intern",
    dates: "Jan – Apr 2025",
    summary:
      "Designed the email approval workflow for Shopify's communications platform, cutting faulty campaigns by 80%.",
  },
  {
    company: "WARG",
    role: "Autonomy Lead",
    dates: "Jan 2024 – present",
    summary:
      "Lead the 15-person autonomy software team at WARG, Waterloo's student drone design team, which won AEAC in 2024 and 2025.",
  },
  {
    company: "AWS Cloud Club",
    role: "Technical Lead",
    dates: "May 2024 – Jan 2025",
    summary:
      "Wrote and ran the club's Amazon SageMaker workshops and mentored 25+ students through the AWS Cloud Practitioner exam.",
  },
  {
    company: "YTY Group",
    role: "ERP/Web Intern",
    dates: "May – Aug 2024",
    summary:
      "Built an employee attendance prediction system in TensorFlow and an offline-first Flutter expense-claims app.",
  },
];
