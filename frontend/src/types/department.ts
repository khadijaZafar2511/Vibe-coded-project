export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  supportedCategories: string[];
  contactEmail: string;
  isActive: boolean;
}
