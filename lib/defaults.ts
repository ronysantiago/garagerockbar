import type { PaymentMethods } from "@/lib/types";

export const INITIAL_BCV_RATE = 939.558;

export const INITIAL_PAYMENT_METHODS: PaymentMethods = {
  usdt: {
    address: "allexxiss@gmail.com",
    network: "Binance Pay",
  },
  bs: {
    bank: "Banco de Venezuela o Mercantil",
    account_type: "Pago móvil",
    account_number: "",
    rif: "15175576",
    holder: "",
    phone: "04147443538",
  },
};
