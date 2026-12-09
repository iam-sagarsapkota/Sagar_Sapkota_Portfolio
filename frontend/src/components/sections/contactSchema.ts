import { z } from "zod";

// Mirrors backend/apps/contact/serializers.py
export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(120, "Use 120 characters or fewer.")
    .refine((v) => !/[\r\n<>]/.test(v), "Remove line breaks and angle brackets."),
  email: z.email("Enter a valid email address.").max(254),
  subject: z
    .string()
    .max(160, "Use 160 characters or fewer.")
    .refine((v) => !/[\r\n]/.test(v), "Remove line breaks.")
    .optional(),
  message: z
    .string()
    .trim()
    .min(10, "Write at least 10 characters.")
    .max(5000, "Use 5,000 characters or fewer."),
  website: z.string().max(200).optional(), // honeypot
});

export type ContactValues = z.infer<typeof contactSchema>;
