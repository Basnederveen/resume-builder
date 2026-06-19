export interface Experience {
  id: string
  company: string
  role: string
  location?: string | null
  startDate?: string | null
  endDate?: string | null
  employmentType?: string | null
  sortOrder: number
}

export interface Project {
  id: string
  name: string
  client?: string | null
  url?: string | null
  startDate?: string | null
  endDate?: string | null
  summary?: string | null
  sortOrder: number
}

export interface Education {
  id: string
  school: string
  degree?: string | null
  field?: string | null
  startDate?: string | null
  endDate?: string | null
  notes?: string | null
  sortOrder: number
}

export interface Skill {
  id: string
  name: string
  category?: string | null
  level?: string | null
  sortOrder: number
}

export interface Tag {
  id: string
  name: string
  sortOrder: number
}

export interface ContentBlock {
  id: string
  type: string
  text: string
  sortOrder: number
  tags: Tag[]
}

export interface BlockLink {
  id: string
  blockId: string
  text: string
  type: string
  ownerType: string
  ownerId: string
  sortOrder: number
}

export interface SocialLink {
  platform: string
  url: string
}

export interface Profile {
  id: string
  label: string
  fullName: string
  headline?: string | null
  email?: string | null
  phone?: string | null
  location?: string | null
  website?: string | null
  socialLinks: SocialLink[]
  photoUrl?: string | null
  dateOfBirth?: string | null
  sortOrder: number
}
