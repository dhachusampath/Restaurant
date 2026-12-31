export type StaffRole = 'ADMIN' | 'MANAGER' | 'WAITER' | 'KITCHEN';
export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'CLEANING';

export type OrderStatus = 'PENDING'| 'PREPARING' | 'SERVED' | 'PAID' | 'CANCELLED';


export interface Staff{
  id: number;
  username:string;
  password_hash:string;
  role:StaffRole,
  created_at?: Date;
}

export interface MenuItem{
  id: number;
  name:string;
  price: number| string;
  category:string;
}

export interface OrderItem{
  name:string;
  price: number;
  quantity: number;
}

export interface Order{
  id? : number;
  order_number: number;
  table_number: number;
  status:OrderStatus;
  items:OrderItem[];
  created_at?: Date;
}
export interface TableMeta{
  tableNumber: number;
  status:TableStatus | string;
  capacity: number;
  lastUpdated: string;
}

export interface ActivityLog{
  activity:string;
  timestamp:string;
}