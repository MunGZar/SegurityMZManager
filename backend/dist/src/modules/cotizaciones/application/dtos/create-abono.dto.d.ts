import { MetodoPago } from '@prisma/client';
export declare class CreateAbonoDto {
    monto: number;
    metodoPago?: MetodoPago;
    referencia?: string;
    notas?: string;
    fecha?: string;
}
