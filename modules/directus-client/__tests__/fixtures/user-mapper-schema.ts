interface Trainee {
  id: number;
  name: string | null;
  notes: string;
}

interface School {
  id: string;
  name: string;
}

// The generator can omit built-in Directus user fields from the host schema.
export interface Schema {
  directus_users: { trainee?: Trainee | number | null; school: School | string | null }[];
  trainees: Trainee[];
  schools: School[];
}
