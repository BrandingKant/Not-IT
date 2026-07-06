export interface Note {
  id: string;
  title: string;
  content: string;
  category: string;
  color: string;
  teamId: string;
  createdAt: any; // Firestore Timestamp
  updatedAt: any; // Firestore Timestamp
  lastEditedBy: string;
  lastEditedById: string;
  ownerId: string;
  ownerName: string;
  isPinned: boolean;
}

export interface Team {
  id: string;
  name: string;
  code: string;
  createdById: string;
  createdByEmail: string;
  members: string[]; // List of user emails or phone numbers
  createdAt: any; // Firestore Timestamp
}

export interface TeamMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  teamId: string;
  createdAt: any; // Firestore Timestamp
}

export interface UserSession {
  uid: string;
  email: string | null;
  phoneNumber: string | null;
  displayName: string | null;
}
