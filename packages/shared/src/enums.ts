export enum UserRole {
  Husband = "husband",
  Wife = "wife"
}

export enum BindingStatus {
  Pending = "pending",
  Active = "active",
  Dissolved = "dissolved"
}

export enum EmotionMode {
  Chat = "chat",
  Angry = "angry",
  Insecure = "insecure",
  Sad = "sad",
  WorkDoubt = "work_doubt"
}

export enum BusinessErrorCode {
  Success = 0,
  Unauthorized = 10001,
  Forbidden = 10003,
  NotFound = 10004,
  ValidationFailed = 10422,
  InternalError = 10500
}
