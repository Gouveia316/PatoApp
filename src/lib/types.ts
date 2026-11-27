export type Profile = {
  id: string
  display_name: string
  color: string
  couple_id: string | null
  created_at: string
}

export type Couple = {
  id: string
  invite_code: string
  duck_name: string
  created_by: string | null
  created_at: string
}

export type Goal = {
  id: string
  couple_id: string
  owner_id: string | null
  title: string
  description: string
  icon: string
  target_date: string | null
  completed_at: string | null
  archived: boolean
  created_by: string
  created_at: string
}

export type Schedule = 'daily' | 'days' | 'weekly'

export type Habit = {
  id: string
  couple_id: string
  goal_id: string | null
  owner_id: string | null
  title: string
  description: string
  icon: string
  kind: 'check' | 'count'
  target: number
  unit: string
  schedule: Schedule
  days: number[]
  times_per_week: number
  time_of_day: string | null
  archived: boolean
  created_by: string
  created_at: string
}

export type HabitValue = { habit_id: string; user_id: string; coins: number; set_by: string }

export type Completion = {
  id: string
  habit_id: string
  user_id: string
  day: string
  count: number
  done: boolean
}

export type LedgerEntry = {
  id: string
  user_id: string
  amount: number | null
  reason: 'habit' | 'goal' | 'shop' | 'reward' | 'reward_refund' | 'message'
  label: string
  habit_id: string | null
  day: string | null
  ref: string | null
  created_at: string
}

export type ShopItem = { id: string; price: number; category: 'hat' | 'glasses' | 'neck' | 'room' }
export type DuckItem = { item_id: string; bought_by: string; equipped: boolean }

export type Reward = {
  id: string
  couple_id: string
  title: string
  description: string
  icon: string
  for_user: string | null
  price: number | null
  priced_by: string | null
  archived: boolean
  created_by: string
  created_at: string
}

export type RewardPurchase = {
  id: string
  reward_id: string
  buyer_id: string
  cost: number
  status: 'pending' | 'approved' | 'rejected' | 'used'
  created_at: string
  decided_at: string | null
  used_at: string | null
}

export type Message = {
  id: string
  sender_id: string
  receiver_id: string
  habit_id: string | null
  kind: 'preset' | 'custom' | 'reaction'
  body: string
  read_at: string | null
  created_at: string
}
