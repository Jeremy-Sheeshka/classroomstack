#!/usr/bin/env python3
"""A follow-along notes sheet for the site's science demo: "Changing states of matter", to fill in while a
video plays beside it. Our own words and drawing (no outside material), letter size, one page.

    python3 tools/gen-matter-notes.py   ->   docs/examples/states-of-matter-notes.pdf
"""
from pathlib import Path
from reportlab.lib.pagesizes import letter
from reportlab.lib.colors import HexColor
from reportlab.pdfgen import canvas

OUT = Path(__file__).resolve().parent.parent / 'docs' / 'examples' / 'states-of-matter-notes.pdf'
INK = HexColor('#1f2a33')
SOFT = HexColor('#5b6b78')
LINE = HexColor('#9aa8b3')
TEAL = HexColor('#127c78')
PALE = HexColor('#eef6f5')

W, H = letter
M = 54  # margin


def blank(c, x, y, width):
    c.setStrokeColor(LINE)
    c.setLineWidth(0.9)
    c.line(x, y - 2, x + width, y - 2)


def sentence(c, y, n, parts):
    """A numbered sentence: parts are text, or a number (the width of a blank to fill in)."""
    c.setFillColor(TEAL)
    c.setFont('Helvetica-Bold', 13)
    c.drawString(M, y, f'{n}.')
    x = M + 22
    c.setFillColor(INK)
    c.setFont('Helvetica', 13)
    for part in parts:
        if isinstance(part, (int, float)):
            blank(c, x + 2, y, part)
            x += part + 6
        else:
            c.drawString(x, y, part)
            x += c.stringWidth(part, 'Helvetica', 13)


def main():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(OUT), pagesize=letter)
    c.setTitle('Changing states of matter: watch and fill in')
    c.setAuthor('Classroom Stack')

    # heading
    c.setFillColor(TEAL)
    c.rect(M, H - M - 30, 5, 30, stroke=0, fill=1)
    c.setFillColor(INK)
    c.setFont('Helvetica-Bold', 24)
    c.drawString(M + 16, H - M - 22, 'Changing states of matter')
    c.setFont('Helvetica', 12.5)
    c.setFillColor(SOFT)
    c.drawString(M + 16, H - M - 42, 'Watch the video and fill in the blanks. Then draw the particles.')
    c.setFillColor(INK)
    c.setFont('Helvetica', 11.5)
    c.drawString(W - M - 230, H - M + 14, 'Name')
    blank(c, W - M - 194, H - M + 14, 194)

    y = H - M - 92
    rows = [
        ['Matter comes in three states: s', 62, ', l', 62, ' and g', 62, '.'],
        ['In a solid, the particles are packed', 96, 'and', 90, 'in place.'],
        ['Heating gives the particles more', 90, ', so they move faster.'],
        ['When ice is heated, it', 96, 'into water.'],
        ['When water is heated, it', 110, 'into water vapour.'],
        ['When water vapour cools, it', 110, 'into droplets.'],
        ['When water cools enough, it', 96, 'into ice.'],
    ]
    for n, parts in enumerate(rows, start=1):
        sentence(c, y, n, parts)
        y -= 38

    # draw the particles
    y -= 14
    c.setFillColor(INK)
    c.setFont('Helvetica-Bold', 14)
    c.drawString(M, y, 'Draw the particles')
    y -= 16
    box_w, box_h, gap = (W - 2 * M - 2 * 18) / 3, 150, 18
    for i, label in enumerate(['Solid', 'Liquid', 'Gas']):
        x = M + i * (box_w + gap)
        c.setFillColor(PALE)
        c.setStrokeColor(LINE)
        c.setLineWidth(1)
        c.roundRect(x, y - box_h, box_w, box_h, 10, stroke=1, fill=1)
        c.setFillColor(TEAL)
        c.setFont('Helvetica-Bold', 13)
        c.drawCentredString(x + box_w / 2, y - box_h - 18, label)
    # between the boxes: heating one way (above), cooling the other (below)
    c.setStrokeColor(SOFT)
    c.setFillColor(SOFT)
    c.setLineWidth(1.4)
    for i in range(2):
        x0 = M + (i + 1) * box_w + i * gap + 2
        x1 = x0 + gap - 4
        for dy, right in ((10, True), (-10, False)):
            yy = y - box_h / 2 + dy
            c.line(x0, yy, x1, yy)
            tip, back = (x1, x1 - 5) if right else (x0, x0 + 5)
            path = c.beginPath()
            path.moveTo(tip, yy); path.lineTo(back, yy + 3.5); path.lineTo(back, yy - 3.5); path.close()
            c.drawPath(path, stroke=0, fill=1)
    c.setFont('Helvetica', 9.5)
    c.drawRightString(W - M, y + 6, 'heating: arrows to the right   ·   cooling: arrows to the left')

    # one thing noticed
    y = y - box_h - 62
    c.setFillColor(INK)
    c.setFont('Helvetica-Bold', 14)
    c.drawString(M, y, 'One thing I noticed in the video')
    for k in range(3):
        blank(c, M, y - 30 - k * 26, W - 2 * M)

    c.setFillColor(SOFT)
    c.setFont('Helvetica', 8.5)
    c.drawString(M, 24, 'A Classroom Stack example handout')
    c.showPage()
    c.save()
    print(OUT)


if __name__ == '__main__':
    main()
