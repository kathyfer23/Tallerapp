"""Genera PDF de cotización con secciones Repuestos y Mano de obra."""
from decimal import Decimal
from io import BytesIO

from django.core.exceptions import ObjectDoesNotExist
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle


def _get_quotation_data(order):
    """Devuelve (parts_data, labor_data, valid_until) desde Quotation si existe, sino desde Order."""
    try:
        quotation = order.quotation
    except ObjectDoesNotExist:
        quotation = None
    if quotation:
        parts = list(quotation.parts.all())
        labor = list(quotation.labor.all())
        valid_until = quotation.valid_until or order.quotation_valid_until
        parts_data = [(p.description, p.quantity, p.unit_price) for p in parts]
        labor_data = [(l.description, l.price) for l in labor]
        return parts_data, labor_data, valid_until
    # Fallback: orden (OrderPart / OrderService)
    parts = list(order.order_parts.all())
    services = list(order.services.all())
    valid_until = order.quotation_valid_until
    parts_data = [(op.part_name or "-", op.quantity, op.unit_price) for op in parts]
    labor_data = [(s.description, s.price) for s in services]
    return parts_data, labor_data, valid_until


def build_cotizacion_pdf(order) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=1.5 * cm,
        leftMargin=1.5 * cm,
        topMargin=1.5 * cm,
        bottomMargin=1.5 * cm,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "Title",
        parent=styles["Heading1"],
        fontSize=16,
        spaceAfter=12,
    )
    h2_style = ParagraphStyle(
        "H2",
        parent=styles["Heading2"],
        fontSize=12,
        spaceAfter=8,
    )
    normal = styles["Normal"]

    # Cabecera
    story = [
        Paragraph("COTIZACIÓN", title_style),
        Paragraph(f"Orden: {str(order.id)[:8]}", normal),
        Paragraph(f"Fecha: {order.created_at.strftime('%d/%m/%Y') if order.created_at else '-'}", normal),
        Spacer(1, 0.5 * cm),
    ]

    # Cliente y vehículo
    customer = order.customer
    vehicle = order.vehicle
    story.append(Paragraph("<b>Cliente</b>", h2_style))
    story.append(Paragraph(f"{customer.name}", normal))
    if customer.phone:
        story.append(Paragraph(f"Tel: {customer.phone}", normal))
    if customer.email:
        story.append(Paragraph(f"Email: {customer.email}", normal))
    story.append(Spacer(1, 0.3 * cm))
    story.append(Paragraph("<b>Vehículo</b>", h2_style))
    story.append(Paragraph(f"{vehicle.brand} {vehicle.model} - {vehicle.plate} ({vehicle.year})", normal))
    story.append(Spacer(1, 0.5 * cm))

    parts_data, labor_data, valid_until = _get_quotation_data(order)

    # Sección 1 - Repuestos
    story.append(Paragraph("<b>Repuestos</b>", h2_style))
    if parts_data:
        data = [["Descripción", "Cantidad", "P. unit.", "Subtotal"]]
        subtotal_parts = Decimal("0")
        for desc, qty, unit_price in parts_data:
            st = qty * unit_price
            subtotal_parts += st
            data.append([
                desc or "-",
                str(qty),
                f"${unit_price:,.2f}",
                f"${st:,.2f}",
            ])
        data.append(["", "", "Subtotal repuestos:", f"${subtotal_parts:,.2f}"])
        t = Table(data, colWidths=[8 * cm, 2 * cm, 3 * cm, 3 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.grey),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 10),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
            ("BACKGROUND", (0, -1), (-1, -1), colors.lightgrey),
            ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ]))
        story.append(t)
    else:
        story.append(Paragraph("Sin repuestos.", normal))
    story.append(Spacer(1, 0.5 * cm))

    # Sección 2 - Mano de obra
    story.append(Paragraph("<b>Mano de obra</b>", h2_style))
    if labor_data:
        data = [["Descripción", "Precio"]]
        subtotal_labor = Decimal("0")
        for desc, price in labor_data:
            subtotal_labor += price
            data.append([desc or "-", f"${price:,.2f}"])
        data.append(["Subtotal mano de obra:", f"${subtotal_labor:,.2f}"])
        t = Table(data, colWidths=[11 * cm, 5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.grey),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
            ("ALIGN", (0, 0), (0, -1), "LEFT"),
            ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 10),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
            ("BACKGROUND", (0, -1), (-1, -1), colors.lightgrey),
            ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ]))
        story.append(t)
    else:
        story.append(Paragraph("Sin mano de obra.", normal))
    story.append(Spacer(1, 0.5 * cm))

    # Total
    subtotal_parts = sum(qty * unit_price for _, qty, unit_price in parts_data)
    subtotal_labor = sum(price for _, price in labor_data)
    total = subtotal_parts + subtotal_labor
    story.append(Paragraph(f"<b>TOTAL: ${total:,.2f}</b>", ParagraphStyle("Total", parent=normal, fontSize=12, spaceBefore=6)))
    story.append(Spacer(1, 0.5 * cm))

    # Pie - validez
    if valid_until:
        story.append(Paragraph(f"Válido hasta: {valid_until.strftime('%d/%m/%Y')}", normal))
    story.append(Paragraph("TallerApp - Cotización", ParagraphStyle("Foot", parent=normal, fontSize=8, textColor=colors.grey)))

    doc.build(story)
    return buffer.getvalue()
