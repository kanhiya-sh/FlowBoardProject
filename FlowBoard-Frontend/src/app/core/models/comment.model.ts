export interface Comment {
  commentId: number;
  cardId: number;
  authorId: number;
  authorName?: string;
  content: string;
  parentCommentId?: number | null;
  createdAt?: string;
  updatedAt?: string;
  isDeleted?: boolean;
  replyCount?: number;
  replies?: Comment[];
  editing?: boolean;
  replying?: boolean;
}
