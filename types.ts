export interface Character {
  id: string;
  name: string;
  role: string;
  description: string;
  orgImageUrl: string;
  backImageUrl: string;
  videoUrl: string;
}

export interface CharacterCardProps {
  character: Character;
  onClick: (character: Character) => void;
}

export interface VideoOverlayProps {
  character: Character | null;
  onClose: () => void;
}

export interface PulitzerSubmission {
  id: string;
  userId: number;
  userName: string;
  imageUrl: string;
  likes: number;
  timestamp: number;
  isLiked?: boolean;
}