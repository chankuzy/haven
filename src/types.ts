export type Congregation = 'mosque' | 'church'

export type NeedCategory =
  | 'medical'
  | 'housing'
  | 'food'
  | 'utilities'
  | 'education'
  | 'other'

export interface ContactInfo {
  /** Masked by default in the UI; only shown in part until requested. */
  phone: string
  /** General area only — never a street address. */
  neighborhood: string
  city: string
}

export interface NeedPost {
  id: string
  title: string
  story: string
  category: NeedCategory
  congregation: Congregation
  institutionName: string
  amountNeeded: number
  amountRaised: number
  contact: ContactInfo
  createdAt: string
  contactRequests: number
  postedBy: string
}

export type UserRole = 'donor' | 'institution'

export interface User {
  id: string
  name: string
  email: string
  passwordHash: string
  role: UserRole
  createdAt: string
}

export interface PublicUser {
  id: string
  name: string
  email: string
  role: UserRole
}

export interface DraftNeedPost {
  title: string
  story: string
  category: NeedCategory
  congregation: Congregation
  institutionName: string
  amountNeeded: number
  phone: string
  neighborhood: string
  city: string
}
