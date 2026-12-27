// Types of the Posimos register SDK, from https://docs.posimos.com/AGENTS.md, section "Types".
// Take them again when the SDK changes.

export interface PosimosSDK {
  on<E extends SdkEvent>(event: E, cb: SdkEventHandler<E>): Disposable;
  once<E extends SdkEvent>(event: E, cb: SdkEventHandler<E>): Disposable;
  intercept<E extends SdkInterceptEvent>(event: E, cb: InterceptorHandler<E>): Disposable;

  readonly orders: OrdersNamespace;
  readonly cart: CartNamespace;
  readonly products: ProductsNamespace;
  readonly stopList: StopListNamespace;
  readonly customers: CustomersNamespace;
  readonly employees: EmployeesNamespace;
  readonly shift: ShiftNamespace;
  readonly loyalty: LoyaltyNamespace;
  readonly merchant: MerchantNamespace;
  readonly connection: ConnectionNamespace;
  readonly interface: InterfaceNamespace;
  readonly printer: PrinterNamespace;
  readonly api: ApiNamespace;
  readonly storage: StorageNamespace;
  readonly extras: ExtrasNamespace;
  readonly app: AppNamespace;            // plain values
  readonly terminal: TerminalNamespace;  // plain values
}

export interface Disposable {
  dispose(): void;
}
export interface OrdersNamespace {
  getActive(): Promise<SdkOrder[]>;
  getCurrent(): Promise<SdkOrder | null>;
  getById(clientTimestampMs: number): Promise<SdkOrder | null>;  // open orders only
  create(options?: { tableId?: number }): Promise<SdkOrder>;
  setPrintText(
    clientTimestampMs: number,
    text: string | null,
    options?: { qrCode?: string; qrCodeTitle?: string },
  ): Promise<SdkResult<SetPrintTextReason>>;
  printReceipt(
    clientTimestampMs: number,
    qrCode?: string,
    qrCodeTitle?: string,
  ): Promise<SdkResult<PrintReceiptReason>>;
}

export interface CartNamespace {
  addItem(productId: number, qty: number, options?: { guestId?: number }): Promise<void>;
  updateItemQuantity(itemId: number, quantity: number): Promise<void>;
  removeItem(itemId: number): Promise<void>;
  setDiscount(params: { amountCents: number; percent?: number }): Promise<void>;
  removeDiscount(): Promise<void>;
  setCustomer(customerId: number): Promise<void>;
  removeCustomer(): Promise<void>;
  findOrCreateAndSetCustomer(data: FindOrCreateCustomerInput): Promise<SdkCustomer>;
  setComment(comment: string | null): Promise<void>;
}

export interface ProductsNamespace {
  getAll(): Promise<SdkProduct[]>;
  getById(id: number): Promise<SdkProduct | null>;
  getByCategory(categoryId: number): Promise<SdkProduct[]>;
  getCategories(): Promise<SdkCategory[]>;
}

export interface StopListNamespace {
  getAll(): Promise<{ dayEndsAt: string; items: SdkStopItem[] }>;
  stop(input: StopTarget & { until: 'today' | null; note?: string | null }): Promise<void>;
  resume(target: StopTarget): Promise<void>;
}

export interface CustomersNamespace {
  find(query: string): Promise<SdkCustomer[]>;
  getById(id: number): Promise<SdkCustomer | null>;
  create(data: CreateCustomerInput): Promise<SdkCustomer>;
  update(id: number, data: UpdateCustomerInput): Promise<SdkCustomer>;
  creditBonus(customerId: number, amountCents: number, description?: string): Promise<SdkCustomer>;
  findOrCreate(data: FindOrCreateCustomerInput): Promise<SdkCustomer>;
}

export interface EmployeesNamespace {
  getCurrent(): Promise<SdkEmployee | null>;
  getAll(): Promise<SdkEmployee[]>;
  getById(id: number): Promise<SdkEmployee | null>;
}

export interface ShiftNamespace {
  getCurrent(): Promise<SdkShift | null>;
  isOpen(): Promise<boolean>;
}

export interface LoyaltyNamespace {
  getGroups(): Promise<SdkLoyaltyGroup[]>;
  getConfig(): Promise<{ maxPercent: number; registrationBonus: number }>;
  createGroup(data: CreateLoyaltyGroupInput): Promise<SdkLoyaltyGroup>;
}

export interface MerchantNamespace {
  getInfo(): Promise<MerchantInfoResult>;
}

export interface ConnectionNamespace {
  isOnline(): Promise<boolean>;
}

export interface InterfaceNamespace {
  // These five return at once, without a Promise.
  notify(config: NotifyConfig): void;
  addButton(location: ButtonLocation, config: ButtonConfig): ButtonHandle;
  updateButton(
    buttonId: string,
    config: Partial<Pick<ButtonConfig, 'label' | 'icon' | 'iconUrl' | 'detail'>>,
  ): void;
  showModal(config: ModalConfig): ModalHandle;
  closeModal(): void;

  confirm(config: ConfirmConfig): Promise<boolean>;
  prompt(config: PromptConfig): Promise<PromptResult>;
  scanBarcode(): Promise<ScanBarcodeResult | null>;
  print(text: string): Promise<SdkPrintResult>;
  printImage(url: string): Promise<SdkPrintResult>;
}

export interface PrinterNamespace {
  getInfo(): Promise<PrinterInfo>;
  print(bytes: Uint8Array): Promise<SdkPrintResult>;
}

export interface ApiNamespace {
  fetch(endpoint: string, options?: RequestInit): Promise<Response>;
  fetchExternal(url: string, options?: RequestInit): Promise<Response>;
}

export interface StorageNamespace {
  get<T = unknown>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
  remove(key: string): Promise<void>;
  clear(): Promise<void>;
  getSecure<T = unknown>(key: string): Promise<T | null>;
  setSecure(key: string, value: unknown): Promise<void>;
  removeSecure(key: string): Promise<void>;
}

export interface ExtrasNamespace {
  get<T = unknown>(key: string): Promise<T | null>;
  getAll(): Promise<Record<string, unknown>>;
  set(key: string, value: unknown): Promise<void>;
  remove(key: string): Promise<void>;
}

export interface AppNamespace {
  readonly id: string;
  readonly version?: string;                   // always '0.0.0' today
  readonly settings: Record<string, unknown>;  // always empty today: use pos.extras
}

export interface TerminalNamespace {
  readonly platform: 'electron' | 'android' | 'ios' | 'web';
  readonly currency: string;            // ISO 4217
  readonly currencySymbol: string;
  readonly language: string;            // of the register app on this device
  readonly timezone: string;            // of the device, IANA
  readonly branchId: number | null;
  readonly cashRegisterId: number | null;
  readonly merchantName: string;
  readonly merchantIdentifier: string;  // subdomain
  readonly country: string;             // ISO 3166-1 alpha-2
}
export interface SdkOrder {
  readonly clientTimestampMs: number;        // the id of the order, never changes
  readonly orderNumber: string;              // receipt number, for display only
  readonly status: 'opened' | 'completed' | 'voided' | 'cancelled' | 'returned' | 'declined';
  readonly isFiscal: boolean;                // the sale has to be fiscalized
  readonly items: readonly SdkOrderItem[];
  readonly customer: SdkCustomer | null;
  readonly employee: { id: number; name: string } | null;
  readonly subtotalCents: number;            // sum of the lines, before discounts
  readonly discountCents: number;            // all discounts together, promotions included
  readonly totalCents: number;               // to pay
  readonly createdAt: string;                // ISO 8601
  readonly comment: string | null;
  readonly discountPercent: number | null;   // null for a discount set as an amount
  readonly discountSource: 'none' | 'loyalty' | 'personal' | 'app' | 'manual';
  readonly tipsAmountCents: number;          // service fee
  readonly serviceFeeTaxCode: number | null;
  readonly loyaltyBonusAccruedCents: number; // bonuses earned with this order
  readonly loyaltyBonusPaidCents: number;    // bonuses spent on this order
  readonly ewalletPaidCents: number;         // paid from the customer's deposit
  readonly type: 'dining_in' | 'delivery' | 'takeaway' | null;
  readonly table: { id: number; name: string } | null;
  readonly guests: readonly SdkOrderGuest[];
  readonly payments: readonly SdkOrderPayment[];
  readonly paidAmountCents: number;
  readonly changeAmountCents: number;
  readonly voidReason: string | null;
  readonly deliveryCostCents: number;
  readonly appContext?: {
    readonly isDiscountOwner: boolean;       // true while your app's own discount is on the order
  };
}
export interface SdkOrderItem {
  readonly id: number;
  readonly productId: number;                // a product, or one of its sizes
  readonly productName: string;
  readonly quantity: number;                 // grams when weighted, pieces otherwise
  readonly pricePerUnitCents: number;        // per piece; per 100 g when weighted
  readonly totalCents: number;               // of the line, before any discount
  readonly offerDiscountCents: number;       // taken off this line by promotions
  readonly otherDiscountCents: number;       // this line's share of the rest of discountCents
  readonly categoryId: number | null;
}
export interface SdkReturnedItem {
  readonly itemId: number;                   // `id` of the line in the order's `items`
  readonly lineId: string | null;            // `line_id` of the line in the REST API
  readonly productId: number;
  readonly productName: string;
  readonly quantity: number;                 // as SdkOrderItem.quantity
  readonly restock: boolean;                 // true when it went back into stock
  readonly amountCents: number;              // given back for this line now
  readonly lineDiscountCents: number;        // all discounts of the whole line at the sale
}
export interface SdkOrderGuest {
  readonly id: number;
  readonly name: string | null;
  readonly items: readonly SdkOrderItem[];
}
export interface SdkOrderPayment {
  readonly id: number;
  readonly methodName: string | null;
  readonly amountCents: number;
  readonly isEwallet: boolean;
}
export interface SdkProduct {
  readonly id: number;
  readonly name: string;
  readonly categoryId: number | null;
  readonly priceCents: number | null;        // in this branch; per 100 g when isWeighted; null: no price
  readonly isWeighted: boolean;
  readonly barcode: string | null;
  readonly plu: string | null;               // the merchant's own product code
  readonly image: string | null;             // URL
  readonly fiscalProgramCode: number | null; // number of the tax in the fiscal service
  readonly categoryName: string | null;
  readonly isVisible: boolean;               // sold in this register's branch
  readonly sizes: readonly { id: number; name: string; price: number }[];  // price in cents
  readonly modifierGroups: readonly {
    id: number;
    name: string;
    isRequired: boolean;                     // exactly one option has to be chosen
    isMultiple: boolean;                     // several options can be chosen
    items: readonly { id: number; name: string }[];
  }[];
}
export interface SdkCategory {
  readonly id: number;
  readonly name: string;
}
export interface SdkStopItem {
  readonly productId: number | null;         // a product or one of its sizes
  readonly modifierItemId: number | null;    // an option; exactly one of the two is set
  readonly note: string | null;
  readonly stoppedAt: number;                // Unix time in milliseconds
  readonly until: number | null;             // the same; null: until somebody brings it back
  readonly stoppedBy: { readonly id: number; readonly name: string } | null;
}

export interface StopTarget {                // exactly one of the two
  productId?: number | null;
  modifierItemId?: number | null;
}
export interface SdkCustomer {
  readonly id: number;
  readonly name: string;
  readonly phone: string | null;
  readonly email: string | null;
  readonly gender: number | null;
  readonly birthdate: string | null;         // see the note on pos.customers
  readonly loyaltyCard: string | null;
  readonly bonusBalanceCents: number;        // bonuses, earned by purchases
  readonly ewalletBalanceCents: number;      // deposit, topped up with money
  readonly loyaltyGroup: SdkLoyaltyGroup | null;
  readonly totalPurchasesCents: number;      // see the note on pos.customers
}
export interface SdkLoyaltyGroup {
  readonly id: number;
  readonly name: string;
  readonly discount: number;                 // percent
  readonly type: number;                     // 1: discount, 2: cashback
  readonly usesEwallet: boolean;
}
export interface SdkEmployee {
  readonly id: number;
  readonly name: string;
  readonly position: string | null;          // name of the position
}
export interface SdkShift {
  readonly id: number;
  readonly cashRegisterId: number;
  readonly openedAt: string;                 // ISO 8601
  readonly closedAt: string | null;          // null while the shift is open
  readonly isFiscal: boolean;
  readonly openingCashCents: number;         // cash in the drawer when the shift was opened
  readonly makeZReport?: boolean;            // only in shift:closed; when absent, treat as true
}
export interface MerchantInfoResult {
  readonly id: number;
  readonly name: string;
  readonly identifier: string;               // subdomain
  readonly currency: string;                 // ISO 4217
  readonly currencySymbol: string;
  readonly country: string;                  // ISO 3166-1 alpha-2
  readonly language: string;                 // of the merchant
  readonly timezone: string;                 // of the merchant, IANA
  readonly logo: string;                     // URL
  readonly merchantUrl: string;
  readonly branchId: number | null;
  readonly cashRegisterId: number | null;
  readonly usesTables: boolean;
  readonly workshops: ReadonlyArray<{ id: number; name: string; isTicketable: boolean }>;
}
export interface PrinterInfo {
  readonly enabled: boolean;
  readonly paperWidthMm: 80 | 58 | null;
  readonly paperWidthChars: number | null;   // 42 for 80 mm, 30 for 58 mm
}
export type ScanSource = 'hardware' | 'camera';

export type SdkEventMap = {
  'order:opened': { order: SdkOrder };
  'order:left': { order: SdkOrder };
  'order:product_added': { order: SdkOrder; item: SdkOrderItem };
  'order:product_removed': { order: SdkOrder; item: SdkOrderItem };
  'order:product_changed': {
    order: SdkOrder;
    action: 'added' | 'removed' | 'quantity_changed';
    item: SdkOrderItem;
  };
  'order:customer_changed': { order: SdkOrder; customerId: number | null };
  'order:discount_changed': {
    order: SdkOrder;
    discountCents: number;
    discountPercent: number | null;
    discountSource: string;
  };
  'order:closed': { order: SdkOrder };
  'order:voided': { order: SdkOrder; reason: string };
  'order:cancelled': { order: SdkOrder };
  'order:returned': { order: SdkOrder };
  'order:partially-returned': {               // from version 1.3.3
    order: SdkOrder;
    items: readonly SdkReturnedItem[];
    amount: number;                          // cents given back now
    payments: readonly SdkOrderPayment[];
    isFinal: boolean;                        // nothing of the order is left
  };
  'checkout:opened': { order: SdkOrder };
  'checkout:closed': { order: SdkOrder };
  'shift:opened': { shift: SdkShift };
  'shift:closed': { shift: SdkShift };
  'report:x-requested': { shift: SdkShift };
  'report:z-requested': { shift: SdkShift };
  'cash:deposit': {
    amountCents: number;
    cashierName: string;
    uid: string;
    transactionId: number;
    isFiscal: boolean;                       // from version 1.3.3; when absent, treat as true
  };
  'cash:withdrawal': {
    amountCents: number;
    cashierName: string;
    uid: string;
    transactionId: number;
    isFiscal: boolean;                       // from version 1.3.3; when absent, treat as true
    subType: 'expense' | 'encashment';
  };
  'employee:logged_in': { employee: SdkEmployee };
  'employee:logged_out': { employee: SdkEmployee };
  'stop_list:changed': Record<string, never>;
  'scanner:scanned': { code: string; source: ScanSource };
  'app:ready': Record<string, never>;
  'app:icon_clicked': { place: ClickOrigin; order: SdkOrder | null };
  'app:modal_closed': Record<string, never>;
  'app:notification_clicked': { title: string; message: string };
};

export type SdkEvent = keyof SdkEventMap;
export type SdkEventHandler<E extends SdkEvent> = (payload: SdkEventMap[E]) => void | Promise<void>;
export type SdkInterceptEventMap = {
  'order:before_close': { order: SdkOrder };
  'employee:before_logout': { employee: SdkEmployee };
  'scanner:before_default': { code: string; source: ScanSource };
};

export type SdkInterceptEvent = keyof SdkInterceptEventMap;

export interface InterceptorContext<E extends SdkInterceptEvent> {
  readonly payload: SdkInterceptEventMap[E];
  readonly meta: Record<string, unknown>;
  handled(): void;
}

export type InterceptorHandler<E extends SdkInterceptEvent> = (
  ctx: InterceptorContext<E>,
  next: () => Promise<void>,
) => void | Promise<void>;
export type SdkResult<R extends string> =
  | { ok: true }
  | { ok: false; reason: R; message?: string };

export type SetPrintTextReason = 'order_not_found' | 'text_too_long' | 'qr_too_long' | 'failed';

export type PrintReceiptReason =
  | 'order_not_found'
  | 'no_printer'
  | 'offline'
  | 'qr_too_long'
  | 'failed';

export type SdkPrintResult = SdkResult<
  'no_printer' | 'offline' | 'failed' | 'unsupported' | 'timeout'
>;

export interface ScanBarcodeResult {
  barcode: string;
}
export interface CreateCustomerInput {
  name: string;
  phone?: string;
  email?: string;
  gender?: number;
  birthdate?: string;                        // YYYY-MM-DD
  loyaltyCard?: string;
  loyaltyGroupId?: number;
  city?: string;
  country?: string;
  address?: string;
  comment?: string;
}

export type UpdateCustomerInput = Partial<CreateCustomerInput>;

export interface FindOrCreateCustomerInput {
  name: string;
  phone?: string;
  loyaltyCard?: string;
}

export interface CreateLoyaltyGroupInput {
  name: string;
  type: 1 | 2;                               // 1: discount, 2: cashback
  discount?: number;                         // percent
  usesEwallet?: boolean;
}
export type ButtonLocation = 'order_actions' | 'order_menu' | 'main_menu' | 'checkout' | 'archive';
export type ClickOrigin = ButtonLocation | 'functions';

export interface ButtonConfig {
  label: string;
  icon?: string;                             // PrimeIcons classes, e.g. 'pi pi-star'
  iconUrl?: string;                          // image URL, used instead of icon
  detail?: string;                           // text on the right, 'checkout' only
  onClick?: () => void | Promise<void>;
  emitIconClicked?: boolean;                 // send app:icon_clicked instead of onClick
}

export interface ButtonHandle extends Disposable {
  buttonId: string;                          // for updateButton
}

export interface ModalConfig {
  title?: string;                            // with a title the window has a close button
  width?: number | string;                   // px or a CSS size, default 90vw
  height?: number | string;                  // px or a CSS size, default 90vh
  onOpen?: () => void;
  onClose?: () => void;
}

export interface ModalHandle {
  close(): void;
}

export interface NotifyConfig {
  title?: string;
  message: string;
  severity?: 'success' | 'info' | 'warn' | 'error';  // default 'info'
  duration?: number;                         // ms, default 4000
  clickable?: boolean;                       // a tap sends app:notification_clicked
}

export interface ConfirmConfig {
  title?: string;                            // default 'Confirm'
  message: string;
  acceptLabel?: string;                      // default 'Yes'
  rejectLabel?: string;                      // default 'No'
}

export interface PromptFieldBase {
  key: string;
  label: string;
  placeholder?: string;
  required?: boolean;                        // from version 1.3.4 the prompt stays open while it is empty
  defaultValue?: string | number | null;
}

export interface PromptTextField extends PromptFieldBase {
  type: 'text';
  scannable?: boolean;                       // shows a scan button
}

export interface PromptNumberField extends PromptFieldBase {
  type: 'number';                            // decimals from version 1.3.4, before that whole numbers
  min?: number;
  max?: number;
}

export interface PromptSelectField extends PromptFieldBase {
  type: 'select';
  options: { label: string; value: string | number }[];
}

export type PromptField = PromptTextField | PromptNumberField | PromptSelectField;

export interface PromptConfig {
  title?: string;
  message?: string;
  fields: PromptField[];
  submitLabel?: string;
  cancelLabel?: string;
}

export type PromptResult = Record<string, string | number | null> | null;
