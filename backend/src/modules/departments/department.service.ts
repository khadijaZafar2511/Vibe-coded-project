import { DepartmentModel, type DepartmentDocument } from './department.model.js';

export interface DepartmentDto {
  id: string;
  name: string;
  code: string;
  description: string;
  supportedCategories: string[];
  contactEmail: string;
  isActive: boolean;
}

function toDepartmentDto(dept: DepartmentDocument): DepartmentDto {
  return {
    id: dept._id.toString(),
    name: dept.name,
    code: dept.code,
    description: dept.description,
    supportedCategories: dept.supportedCategories,
    contactEmail: dept.contactEmail,
    isActive: dept.isActive,
  };
}

export async function listActiveDepartments(): Promise<DepartmentDto[]> {
  const departments = await DepartmentModel.find({ isActive: true }).sort({ name: 1 });
  return departments.map(toDepartmentDto);
}
