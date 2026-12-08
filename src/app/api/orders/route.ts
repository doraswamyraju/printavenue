import { NextRequest, NextResponse } from 'next/server';
import { getAllOrders, insertOrder } from '@/lib/databaseService';
import { Order } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const orders = await getAllOrders();
    return NextResponse.json({ orders });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderId = `PA-${body.year || 2027}-${randomSuffix}`;

    const newOrder: Order = {
      id: orderId,
      createdAt: new Date().toISOString(),
      customerName: body.customerName,
      customerEmail: body.customerEmail || '',
      customerPhone: body.customerPhone,
      shippingAddress: body.shippingAddress || {
        street: 'Store Pickup',
        city: 'Store Counter',
        state: '-',
        pincode: '-',
      },
      productId: body.productId,
      productTitle: body.productTitle,
      year: body.year,
      quantity: body.quantity,
      unitPrice: body.unitPrice,
      totalAmount: body.totalAmount,
      status: body.status || 'Order Placed',
      statusHistory: [
        {
          status: body.status || 'Order Placed',
          timestamp: new Date().toISOString(),
          note:
            body.orderType === 'calendar-5stage'
              ? `5-Stage Calendar Studio order (${body.fulfillmentMethod === 'pickup' ? 'Store Pickup' : 'Home Delivery'})`
              : body.orderType === 'visiting-card'
              ? `Visiting Card order (${body.visitingCardConfig?.mode || 'studio'} mode · ${body.fulfillmentMethod === 'pickup' ? 'Store Pickup' : 'Home Delivery'})`
              : 'Order placed by customer via live customizer.',
        },
      ],
      sheets: body.sheets || [],
      ...(body.orderType ? { orderType: body.orderType } : {}),
      ...(body.fulfillmentMethod ? { fulfillmentMethod: body.fulfillmentMethod } : {}),
      ...(body.paymentMethod ? { paymentMethod: body.paymentMethod } : {}),
      ...(body.paymentScreenshotUrl ? { paymentScreenshotUrl: body.paymentScreenshotUrl } : {}),
      ...(body.calendarStudioConfig ? { calendarStudioConfig: body.calendarStudioConfig } : {}),
      ...(body.visitingCardConfig ? { visitingCardConfig: body.visitingCardConfig } : {}),
    };

    await insertOrder(newOrder);

    return NextResponse.json({ success: true, order: newOrder }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create order' },
      { status: 500 }
    );
  }
}
