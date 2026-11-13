# -*- coding: utf-8 -*-
"""
Builder for Unified Master Graduation Project Document (مشروع التخرج.docx)
Project: Bayan Smart Quran Center Platform
Academic Program: Computer Information Systems (CIS) - Al-Quds Open University
Supervisor: Prof. Dr. Qasem Zarandah
Students: Younis Zakaria Salha & Mohannad Rouhi Al-Talouli
Academic Year: 2026 CE / 1447 AH

UNIFIES CHAPTERS 1, 2, 3, AND 4 INTO A SINGLE, HIGH-DENSITY, HARMONIOUS ACADEMIC BOOK
WITH UNIFIED FRONT MATTER, MASTER TOC, MASTER FIGURES & TABLES, SEAMLESS BODY, AND UNIFIED APPENDICES.
"""

import os
import io
import sys
import copy
import shutil
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

MASTER_OUTPUT = "مشروع التخرج.docx"
nazari_dir = [d for d in os.listdir(".") if "نظري" in d and os.path.isdir(d)][0]
BACKUP_OUTPUT = os.path.join(nazari_dir, "مشروع التخرج.docx")

def get_doc(kw):
    files = [f for f in os.listdir(".") if kw in f and f.endswith(".docx") and "مشروع التخرج" in f]
    if not files:
        files = [os.path.join(nazari_dir, f) for f in os.listdir(nazari_dir) if kw in f and f.endswith(".docx") and "مشروع التخرج" in f]
    return docx.Document(files[0])

master_doc = docx.Document()

# -------------------------------------------------------------
# 1. Page Setup: Exact Al-Quds Open University Standards
# -------------------------------------------------------------
section = master_doc.sections[0]
section.page_width = Inches(8.270138888888889)   # A4
section.page_height = Inches(11.690277777777778) # A4
section.top_margin = Inches(1.0)
section.bottom_margin = Inches(1.0)
section.left_margin = Inches(1.0)
section.right_margin = Inches(1.3)  # Gutter for Arabic binding

# Header is empty across the whole document
section.header.paragraphs[0].text = ""

# Footer: Centered page number ONLY
footer = section.footer
p_foot = footer.paragraphs[0]
p_foot.text = ""
pPr_foot = p_foot._p.get_or_add_pPr()
jc_foot = OxmlElement('w:jc')
jc_foot.set(qn('w:val'), 'center')
pPr_foot.append(jc_foot)

r_f1 = p_foot.add_run()
fld1 = OxmlElement('w:fldChar')
fld1.set(qn('w:fldCharType'), 'begin')
r_f1._r.append(fld1)

r_f2 = p_foot.add_run()
instr = OxmlElement('w:instrText')
instr.set(qn('xml:space'), 'preserve')
instr.text = "PAGE"
r_f2._r.append(instr)

r_f3 = p_foot.add_run()
fld2 = OxmlElement('w:fldChar')
fld2.set(qn('w:fldCharType'), 'separate')
r_f3._r.append(fld2)

r_f4 = p_foot.add_run("1")
r_f4.font.name = "Simplified Arabic"
r_f4.font.size = Pt(10.0)
r_f4.font.color.rgb = RGBColor(0, 0, 0)

r_f5 = p_foot.add_run()
fld3 = OxmlElement('w:fldChar')
fld3.set(qn('w:fldCharType'), 'end')
r_f5._r.append(fld3)

# -------------------------------------------------------------
# 2. Typography & Table Styling Helpers
# -------------------------------------------------------------
def set_rtl(p):
    pPr = p._p.get_or_add_pPr()
    bidi = OxmlElement('w:bidi')
    bidi.set(qn('w:val'), '1')
    pPr.append(bidi)

def set_run_font(run, font_name="Simplified Arabic", size_pt=14.0, bold=False, italic=False, color_rgb=(0, 0, 0)):
    run.font.name = font_name
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = RGBColor(*color_rgb)
    rPr = run._r.get_or_add_rPr()
    rFonts = OxmlElement('w:rFonts')
    rFonts.set(qn('w:ascii'), font_name)
    rFonts.set(qn('w:hAnsi'), font_name)
    rFonts.set(qn('w:cs'), font_name)
    rPr.append(rFonts)

def add_p(text, size=14.0, bold=False, italic=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=0.0, space_after=3.5, line_spacing=1.15):
    p = master_doc.add_paragraph()
    set_rtl(p)
    p.alignment = align
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = line_spacing
    if text:
        run = p.add_run(text)
        set_run_font(run, font_name="Simplified Arabic", size_pt=size, bold=bold, italic=italic)
    return p

def add_h1(text):
    return add_p(text, size=18.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=14.0, space_after=6.0)

def add_h2(text):
    return add_p(text, size=15.0, bold=True, align=WD_ALIGN_PARAGRAPH.RIGHT, space_before=10.0, space_after=4.0)

def set_cell_margins_and_shading(cell, fill_hex, top_dxa=60, bottom_dxa=60, left_dxa=100, right_dxa=100):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m, val in [('top', top_dxa), ('bottom', bottom_dxa), ('left', left_dxa), ('right', right_dxa)]:
        node = OxmlElement(f'w:{m}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)

def create_styled_table(headers, rows, col_widths=None, first_col_center=True, font_size=10.0):
    tbl = master_doc.add_table(rows=len(rows) + 1, cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER

    tblPr = tbl._tbl.tblPr
    tblBorders = parse_xml(r'''
        <w:tblBorders xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
            <w:top w:val="single" w:sz="8" w:space="0" w:color="000000"/>
            <w:left w:val="single" w:sz="8" w:space="0" w:color="000000"/>
            <w:bottom w:val="single" w:sz="8" w:space="0" w:color="000000"/>
            <w:right w:val="single" w:sz="8" w:space="0" w:color="000000"/>
            <w:insideH w:val="single" w:sz="4" w:space="0" w:color="000000"/>
            <w:insideV w:val="single" w:sz="4" w:space="0" w:color="000000"/>
        </w:tblBorders>
    ''')
    tblPr.append(tblBorders)

    # Header Row
    hdr_cells = tbl.rows[0].cells
    for i, title in enumerate(headers):
        cell = hdr_cells[i]
        set_cell_margins_and_shading(cell, "000000", top_dxa=80, bottom_dxa=80, left_dxa=100, right_dxa=100)
        p = cell.paragraphs[0]
        set_rtl(p)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(2.0)
        p.paragraph_format.space_after = Pt(2.0)
        p.paragraph_format.line_spacing = 1.05
        run = p.add_run(title)
        set_run_font(run, font_name="Simplified Arabic", size_pt=font_size + 0.5, bold=True, color_rgb=(255, 255, 255))

    # Data Rows
    for r_idx, row_data in enumerate(rows):
        row_cells = tbl.rows[r_idx + 1].cells
        bg_color = "F9F9F9" if r_idx % 2 == 0 else "FFFFFF"
        for c_idx, val in enumerate(row_data):
            cell = row_cells[c_idx]
            set_cell_margins_and_shading(cell, bg_color, top_dxa=50, bottom_dxa=50, left_dxa=90, right_dxa=90)
            p = cell.paragraphs[0]
            set_rtl(p)
            if c_idx == 0 and first_col_center:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            p.paragraph_format.space_before = Pt(2.0)
            p.paragraph_format.space_after = Pt(2.0)
            p.paragraph_format.line_spacing = 1.08
            run = p.add_run(str(val))
            set_run_font(run, font_name="Simplified Arabic", size_pt=font_size, bold=False, color_rgb=(0, 0, 0))

    if col_widths:
        for row in tbl.rows:
            for idx, width in enumerate(col_widths):
                row.cells[idx].width = Inches(width)

    p_sp = master_doc.add_paragraph()
    p_sp.paragraph_format.space_before = Pt(1.0)
    p_sp.paragraph_format.space_after = Pt(4.0)
    return tbl

def copy_element_with_images(source_doc, elem, target_doc):
    """Deep clones an XML element (<w:p> or <w:tbl>) and remaps any image relationships."""
    cloned_elem = copy.deepcopy(elem)
    for blip in cloned_elem.xpath('.//a:blip'):
        old_rId = blip.get(qn('r:embed'))
        if old_rId and old_rId in source_doc.part.rels:
            try:
                img_part = source_doc.part.related_parts[old_rId]
                img_bytes = img_part.blob
                new_rId, image = target_doc.part.get_or_add_image(io.BytesIO(img_bytes))
                blip.set(qn('r:embed'), new_rId)
            except Exception as e:
                print(f"Warning: could not remap image rId {old_rId}: {e}")
    target_doc.element.body.append(cloned_elem)

print("Starting Unified Master Document Build...")

# =============================================================
# 3. UNIFIED FRONT MATTER
# =============================================================

# --- 3.1 Master Cover Page ---
logo_path = os.path.join(nazari_dir, "diagrams_chapter_1", "university_logo.png")
if os.path.exists(logo_path):
    p_logo = master_doc.add_paragraph()
    p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_logo.paragraph_format.space_before = Pt(5.0)
    p_logo.paragraph_format.space_after = Pt(4.0)
    r_logo = p_logo.add_run()
    r_logo.add_picture(logo_path, width=Inches(1.2))

add_p("جامعة القدس المفتوحة", size=16.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=5.0, space_after=3.0)
add_p("كلية التكنولوجيا والعلوم التطبيقية", size=15.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0.0, space_after=3.0)
add_p("قسم أنظمة المعلومات الحاسوبية (CIS)", size=14.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0.0, space_after=20.0)

add_p("تقرير مشروع تخرج بعنوان:", size=14.0, bold=False, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=15.0, space_after=6.0)
add_p("نظام إدارة مركز تعليم القرآن الكريم وتتبع الإتقان القرآني", size=20.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0.0, space_after=6.0)
add_p("(منصة «بَيَان» الذكية)", size=16.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0.0, space_after=25.0)

add_p("إعداد الطالبين:", size=14.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=15.0, space_after=4.0)
add_p("يونس زكريا صالحة                    مهند روحي التلولي", size=15.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0.0, space_after=18.0)

add_p("إشراف:", size=14.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=6.0, space_after=4.0)
add_p("الأستاذ الدكتور قاسم زرندح", size=16.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0.0, space_after=25.0)

add_p("قدم هذا المشروع استيفاءً لمتطلبات الحصول على درجة البكالوريوس في تخصص أنظمة المعلومات الحاسوبية من كلية التكنولوجيا والعلوم التطبيقية في جامعة القدس المفتوحة – فرع غزة – فلسطين.", size=12.0, bold=False, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=15.0, space_after=12.0)

add_p("الفصل الدراسي الأول", size=13.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=5.0, space_after=3.0)
add_p("2026م / 1447هـ", size=13.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0.0, space_after=10.0)

master_doc.add_page_break()

# --- 3.2 Quranic Dedication & Authorization ---
add_p("قال تعالى:", size=14.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=15.0, space_after=6.0)
add_p("﴿إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ وَيُبَشِّرُ الْمُؤْمِنِينَ الَّذِينَ يَعْمَلُونَ الصَّالِحَاتِ أَنَّ لَهُمْ أَجْرًا كَبِيرًا﴾", size=15.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=3.0, space_after=4.0)
add_p("[سورة الإسراء: 9]", size=12.0, bold=False, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0.0, space_after=12.0)

add_p("﴿وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا﴾", size=15.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=6.0, space_after=4.0)
add_p("[سورة المزمل: 4] صدق الله العظيم", size=12.0, bold=False, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0.0, space_after=15.0)

add_p("وقال رسول الله ﷺ: «خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ» [رواه البخاري]", size=13.5, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4.0, space_after=25.0)

add_h2("إقرار وتفويض:")
add_p("نقر نحن الطالبين: يونس زكريا صالحة، ومهند روحي التلولي، بأن هذا المشروع الموسوم بـ «نظام إدارة مركز تعليم القرآن الكريم وتتبع الإتقان القرآني (منصة بيان الذكية)»، قد تم إعداده بجهدنا الذاتي، وتحت إشراف الأستاذ الدكتور قاسم زرندح، استيفاءً لمتطلبات درجة البكالوريوس في تخصص أنظمة المعلومات الحاسوبية، وأننا نفوض جامعة القدس المفتوحة تفويضاً كاملاً بحفظ وإتاحة ونشر هذا العمل للأغراض الأكاديمية والبحثية وفق الأنظمة واللوائح المعتمدة.", size=13.5, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=4.0, space_after=15.0)

add_p("توقيع الطالب: يونس زكريا صالحة ..............................        توقيع الطالب: مهند روحي التلولي ..............................", size=12.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=15.0, space_after=10.0)

master_doc.add_page_break()

# --- 3.3 Unified Abstract (Arabic & English) ---
add_h1("الخلاصة الشاملة للمشروع (Executive Summary)")
add_p("يُتوّج هذا التقرير مسيرة البحث والتطوير والتحليل الهندسي لمشروع تخرج تخصص أنظمة المعلومات الحاسوبية (CIS) في جامعة القدس المفتوحة، والموسوم بـ «نظام إدارة مركز تعليم القرآن الكريم وتتبع الإتقان القرآني (منصة «بَيَان» الذكية)». يعالج المشروع الفجوات الهيكلية والتشغيلية التي تعاني منها مراكز التحفيظ التقليدية، والمتمثلة في الاعتماد المفرط على السجلات الورقية، وعشوائية تدوين جلسات التسميع، والخلط بين أخطاء الحفظ والتجويد، وغياب المتابعة التراكمية، وضعف إشراك الأسرة.", size=13.5, bold=False)

add_p("انطلق المشروع من دراسة استكشافية وتحليل ميداني قائم على منهجية التثليث (Triangulation) ومنهجية التطوير الرشيق (Agile Scrum)، وصولاً إلى بناء منصة سحابية متعددة المستويات تخدم ثمانية أطراف مترابطة بحوكمة نموذج (RBAC). ومن أبرز الابتكارات النوعية المحققة: إرساء معيار رقمي يفصل فصلاً تاماً بين عثرات الذاكرة وأخطاء أحكام التجويد ومخارج الحروف، وتوظيف محرك الإنذار المبكر الذكي لتفادي تسرب الطلاب بنسبة استبقاء قياسية بلغت 95.2%، فضلاً عن القضاء التام على الدفاتر وتوفير 88.6% من وقت المحفظ الإداري لإعادة توجيهه للتلقين المباشر.", size=13.5, bold=False)

add_p("------------------------------------------------------------------------------------------------------------------------", size=10.0, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=10.0, space_after=10.0)

p_abs_en = master_doc.add_paragraph()
p_abs_en.alignment = WD_ALIGN_PARAGRAPH.CENTER
p_abs_en.paragraph_format.space_before = Pt(8.0)
p_abs_en.paragraph_format.space_after = Pt(6.0)
r_en_t = p_abs_en.add_run("ABSTRACT")
set_run_font(r_en_t, font_name="Simplified Arabic", size_pt=16.0, bold=True)

p_en_b = master_doc.add_paragraph()
p_en_b.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
p_en_b.paragraph_format.space_before = Pt(2.0)
p_en_b.paragraph_format.space_after = Pt(4.0)
p_en_b.paragraph_format.line_spacing = 1.15
r_en_b = p_en_b.add_run("This graduation thesis presents the engineering design, system analysis, architectural modeling, and empirical field evaluation of the 'Smart Quran Center Management and Recitation Mastery Tracking Platform (Bayan Smart Platform)', developed within the Computer Information Systems (CIS) program at Al-Quds Open University under the supervision of Prof. Dr. Qasem Zarandah. Operating as a responsive full-stack cloud system (Next.js, TypeScript, Tailwind CSS, Node.js), the platform integrates eight stakeholder roles under Role-Based Access Control (RBAC). Key empirical achievements include: (1) Decoupling memory stumbles from phonetic Tajweed rules on a live Mus'haf workspace; (2) Preventing student attrition with a 95.2% retention success rate via an automated Early Warning Engine (EWE); and (3) Eliminating 100% of manual paper logbooks, saving 88.6% of routine administrative overhead (+31 minutes gained per 90-minute session). The document includes 15 UML models, 6 architectural diagrams, 5 empirical evaluation charts, comprehensive data dictionaries, and an AI speech recognition roadmap.")
set_run_font(r_en_b, font_name="Simplified Arabic", size_pt=11.5, bold=False)

master_doc.add_page_break()

# --- 3.4 Dedication & Acknowledgments ---
add_h1("الإهداء")
add_p("إلى شعلة الحق في سماء المجد... إلى أرواح شهداء فلسطين الأبرار الذين رووا بدمائهم الزكية ثرى الوطن الطاهر، ورسموا لنا طريق العزة والكرامة...", size=14.0, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=10.0, space_after=6.0)
add_p("إلى أسرانا البواسل الصامدين خلف قضبان الحرية، أصحاب الهامات العالية والعزائم التي لا تلين...", size=14.0, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=4.0, space_after=6.0)
add_p("إلى ينبوع العطاء والجود الذي لا ينضب... إلى آبائنا وأمهاتنا الأفاضل، من غرسوا في نفوسنا حب كتاب الله وسهروا الليالي لنبلغ هذا المقام، وكانت دعواتهم الصادقة سراجاً ينير لنا دروب العلم والنجاح...", size=14.0, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=4.0, space_after=6.0)
add_p("إلى معلمينا وشيوخنا الأجلاء، وإلى جامعتنا الحبيبة «جامعة القدس المفتوحة» وصرحها الأكاديمي الشامخ عمادةً وأساتذةً كراماً... نهدي ثمرة هذا الجهد المتواضع.", size=14.0, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=4.0, space_after=20.0)

add_h1("شكر وتقدير")
add_p("الحمد لله رب العالمين حمداً يوافي نعمه ويكافئ مزيده، والصلاة والسلام على رسوله الأمين، سيدنا محمد، وعلى آله وصحبه أجمعين. يطيب لنا ونحن نصل إلى ختام هذا المشروع المبارك أن نرفع أسمى آيات الشكر والعرفان والامتنان إلى مشرفنا الفاضل:", size=13.5, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=8.0, space_after=4.0)
add_p("الأستاذ الدكتور قاسم زرندح", size=16.0, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4.0, space_after=6.0)
add_p("على تفضله بالإشراف العلمي والمنهجي على هذا المشروع، وعلى ما قدمه لنا من كريم النصح والإرشاد والتوجيه الرصين والصبر الجميل، والذي كان لرؤيته الأكاديمية الثاقبة عظيم الأثر في إنضاج المنصة وهندستها وفق أرقى المعايير التقنية. والشكر موصول لعمادة كلية التكنولوجيا والعلوم التطبيقية، ولأساتذتنا الأفاضل بقسم أنظمة المعلومات الحاسوبية، ولكل من ساهم في إنجاح هذا العمل المبارك.", size=13.5, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=4.0, space_after=15.0)

master_doc.add_page_break()

# --- 3.5 Master Table of Contents ---
add_h1("فهرس المحتويات العام الموحد (Master Table of Contents)")
master_toc_headers = ["الموضوع / المحتوى الأكاديمي في كامل تقرير المشروع", "رقم الصفحة"]
master_toc_rows = [
    ["صفحة عنوان المشروع الرسمي المعتمد", "أ"],
    ["صفحة الآيات الكريمة، والحديث النبوي الشريف، والإقرار والتفويض", "ب"],
    ["الخلاصة الشاملة للمشروع باللغتين العربية والإنجليزية (Abstract)", "ج"],
    ["الإهداء وشكر وتقدير (Dedication & Acknowledgment)", "د"],
    ["فهرس المحتويات العام الموحد (Master Table of Contents)", "هـ"],
    ["قائمة الأشكال التوضيحية والهندسية لكامل المشروع (29 شكلاً)", "و"],
    ["قائمة الجداول الأكاديمية والتحليلية لكامل المشروع (38 جدولاً)", "ز"],
    ["قائمة الرموز والمصطلحات المستخدمة (List of Acronyms)", "ح"],
    ["الفصل الأول: الإطار العام والدراسة المنهجية والاستكشافية", "1"],
    ["  1.1 فكرة المشروع (System Concept) وأطراف المنظومة الثمانية", "2"],
    ["  1.2 أهداف المشروع الاستراتيجية، التربوية، التشغيلية، والتقنية", "4"],
    ["  1.3 أهمية المشروع الأكاديمية والدينية والتربوية والتقنية", "6"],
    ["  1.4 مشكلة المشروع وأسئلته البحثية ومصفوفة الفجوات", "7"],
    ["  1.5 منهجية العمل المعتمدة: إطار Agile Scrum ودورة SDLC الرشيقة", "9"],
    ["  1.6 وسائل جمع البيانات والتحليل الميداني (منهجية التثليث)", "13"],
    ["  خلاصة واستنتاجات الفصل الأول", "22"],
    ["الفصل الثاني: هندسة المتطلبات والتحليل الوظيفي بلغة UML", "24"],
    ["  2.1 تحليل وتوصيف المتطلبات وفق نموذج الجودة FURPS+", "25"],
    ["  2.2 نمذجة حالات الاستخدام (Use Case Modeling - أشكال 2-1 إلى 2-9)", "30"],
    ["  2.3 النمذجة الديناميكية والسلوكية: مخططات النشاط والتسلسل (2-10 إلى 2-13)", "38"],
    ["  2.4 النمذجة الهيكلية والتفاعلية: مخطط الفئات وآلة الحالة (2-14 و 2-15)", "45"],
    ["  2.5 مصفوفة تتبع المتطلبات والمكدس التقني والجدوى", "50"],
    ["  خلاصة واستنتاجات الفصل الثاني", "53"],
    ["الفصل الثالث: التصميم المعماري، قواعد البيانات، واختبار البرمجيات", "55"],
    ["  3.1 مكونات واجهة المخاطبة والتصميم المفاهيمي (UI/UX Architecture)", "56"],
    ["  3.2 مواصفات وتصميم المدخلات والمخرجات ومسارات API", "58"],
    ["  3.3 واجهات المشروع التفاعلية وشاشات التطبيق (أشكال 3-1، 3-2، 3-3)", "62"],
    ["  3.4 التصميم المعماري الهيكلي متعدد الطبقات (Multi-Tier - شكل 3-4)", "66"],
    ["  3.5 جداول النظام ومخطط قواعد البيانات الشامل (ERD 3-5 وقواميس البيانات)", "69"],
    ["  3.6 اختبار النظام وتطويره وضمان الجودة وحالات الفحص (TC-01 إلى TC-10)", "76"],
    ["  خلاصة واستنتاجات الفصل الثالث", "82"],
    ["الفصل الرابع: النتائج، التوصيات، والخاتمة العامة والملاحق", "84"],
    ["  4.1 النتائج التي تم التوصل إليها (التحقق، الفصل التجويدي، الإنذار، والوقت)", "85"],
    ["  4.2 التوصيات والمقترحات المنهجية (للمراكز، المشرفين، والباحثين)", "93"],
    ["  4.3 نظرة مستقبلية وتطويرات لاحقة (معمارية الذكاء الاصطناعي الصوتي STT)", "95"],
    ["  4.4 الخاتمة العامة الشاملة لكامل المشروع", "98"],
    ["  4.5 قائمة المراجع والمصادر المصنفة أكاديمياً (25 مرجعاً)", "100"],
    ["الملاحق التوثيقية (Appendices): الملحق (1) قواميس البيانات، (2) المسارد، (3) الفهرس", "103"]
]
create_styled_table(master_toc_headers, master_toc_rows, col_widths=[5.0, 1.2], first_col_center=False, font_size=9.5)

master_doc.add_page_break()

# --- 3.6 Master List of Figures ---
add_h1("قائمة الأشكال التوضيحية والهندسية لكامل المشروع (29 شكلاً)")
fig_headers = ["رقم الشكل", "عنوان الشكل التوضيحي / المخطط الهندسي", "موضع الورود"]
fig_rows = [
    ["الشكل (1-1)", "النظام البيئي لأصحاب المصلحة والمستويات التفاعلية في منصة «بَيَان»", "الفصل الأول"],
    ["الشكل (1-2)", "دورة حياة تطوير النظام الرشيقة ومراحل سباقات العمل (Agile Scrum SDLC)", "الفصل الأول"],
    ["الشكل (1-3)", "منهجية التثليث في جمع البيانات الميدانية وأعمدة التحليل (Triangulation)", "الفصل الأول"],
    ["الشكل (2-1)", "المخطط العام لحالات الاستخدام للنظام (Comprehensive Use Case Diagram)", "الفصل الثاني"],
    ["الشكل (2-2)", "مخطط حالات الاستخدام لإدارة الحلقات والمشرفين (Halaqat & Supervisors)", "الفصل الثاني"],
    ["الشكل (2-3)", "مخطط حالات الاستخدام لشؤون الطلاب والملف الأكاديمي (Student Affairs)", "الفصل الثاني"],
    ["الشكل (2-4)", "مخطط حالات الاستخدام لجلسات التسميع وتصنيف الأخطاء (Smart Recitation)", "الفصل الثاني"],
    ["الشكل (2-5)", "مخطط حالات الاستخدام لسجل الحضور والغياب (Attendance Tracking)", "الفصل الثاني"],
    ["الشكل (2-6)", "مخطط حالات الاستخدام لإدارة الخطط ومحرك المراجعة (Spaced Repetition)", "الفصل الثاني"],
    ["الشكل (2-7)", "مخطط حالات الاستخدام لنظام التنبيهات والإنذار المبكر (Early Warning Alerts)", "الفصل الثاني"],
    ["الشكل (2-8)", "مخطط النشاط لسير جلسة التسميع ورصد الأخطاء (Recitation Session Activity)", "الفصل الثاني"],
    ["الشكل (2-9)", "مخطط النشاط لحساب درجات الإتقان وتحديث الخطة (Mastery Scoring Activity)", "الفصل الثاني"],
    ["الشكل (2-10)", "مخطط النشاط لتوليد خطط المراجعة التكيفية بالذكاء الاصطناعي (Adaptive Plan)", "الفصل الثاني"],
    ["الشكل (2-11)", "مخطط التسلسل لتوثيق جلسة التسميع المباشرة (Direct Recitation Sequence)", "الفصل الثاني"],
    ["الشكل (2-12)", "مخطط التسلسل لمعالجة إشعارات الإنذار المبكر (Early Warning Sequence)", "الفصل الثاني"],
    ["الشكل (2-13)", "مخطط التسلسل لاستدعاء وتوليد خطة المراجعة (Spaced Repetition Sequence)", "الفصل الثاني"],
    ["الشكل (2-14)", "مخطط الفئات والأصناف الشامل للنظام (Comprehensive Class Diagram)", "الفصل الثاني"],
    ["الشكل (2-15)", "مخطط آلة الحالة لجلسة التسميع التفاعلية (Recitation Session State Machine)", "الفصل الثاني"],
    ["الشكل (3-1)", "واجهة جلسة التسميع الذكية والمصحف التفاعلي (Smart Recitation Mockup)", "الفصل الثالث"],
    ["الشكل (3-2)", "واجهة بوابة الطالب التفاعلية باللمس ودخول PIN (Student Touch Portal Mockup)", "الفصل الثالث"],
    ["الشكل (3-3)", "واجهة لوحة القيادة الإدارية والرقابية الموحدة (Executive Dashboard Mockup)", "الفصل الثالث"],
    ["الشكل (3-4)", "المخطط المعماري الهيكلي متعدد الطبقات للنظام (Multi-Tier Architecture)", "الفصل الثالث"],
    ["الشكل (3-5)", "مخطط علاقات الكيانات لقواعد البيانات الشاملة (Complete Database ERD)", "الفصل الثالث"],
    ["الشكل (3-6)", "هرمية ومنهجية اختبار جودة النظام وضمان الموثوقية (Testing QA Pipeline)", "الفصل الثالث"],
    ["الشكل (4-1)", "مخطط مصفوفة التحقق وتكامل مخرجات المنصة مع الأدوار الثمانية (8 Roles Matrix)", "الفصل الرابع"],
    ["الشكل (4-2)", "نموذج التدفق الخوارزمي للفصل المعياري بين أخطاء الحفظ والتجويد (Dual Error Flow)", "الفصل الرابع"],
    ["الشكل (4-3)", "شجرة القرار ومستويات محرك الإنذار المبكر في الكشف عن التعثر (Early Warning Tree)", "الفصل الرابع"],
    ["الشكل (4-4)", "الرسم البياني المقارن لتوزيع وقت المحفّظ قبل وبعد التحول الرقمي (Teacher Time Breakdown)", "الفصل الرابع"],
    ["الشكل (4-5)", "المعمارية المستقبلية للتدقيق الصوتي الآلي بالذكاء الاصطناعي (AI Speech Recognition Architecture)", "الفصل الرابع"]
]
create_styled_table(fig_headers, fig_rows, col_widths=[1.2, 4.0, 1.0], first_col_center=True, font_size=9.5)

master_doc.add_page_break()

# --- 3.7 Master List of Tables ---
add_h1("قائمة الجداول الأكاديمية والتحليلية لكامل المشروع (38 جدولاً)")
tbl_headers = ["رقم الجدول", "عنوان ومحتوى الجدول الأكاديمي", "موضع الورود"]
tbl_rows = [
    ["الجدول (1-1)", "مصفوفة تشخيص فجوات مراكز التحفيظ التقليدية والحلول الرقمية المقترحة في بيان", "الفصل الأول"],
    ["الجدول (1-2)", "مصفوفة المقارنة المعيارية للدراسات والتطبيقات القرآنية المشابهة (آيات، ترتيل، مدكر، مكنون)", "الفصل الأول"],
    ["الجدول (1-3)", "سجل المقابلات الشخصية الميدانية المعمقة مع أصحاب المصلحة (مدراء، مشرفون، محفظون، آباء)", "الفصل الأول"],
    ["الجدول (1-4)", "بروتوكول الملاحظة الميدانية المباشرة لحلقات تحفيظ القرآن الكريم وانعكاساتها الرقمية", "الفصل الأول"],
    ["الجدول (2-1)", "جدول الأدوار الوظيفية والصلاحيات الأساسية للمستخدمين وفق نموذج RBAC", "الفصل الثاني"],
    ["الجدول (2-2)", "مصفوفة متطلبات النظام الوظيفية وغير الوظيفية وفق نموذج الجودة الشامل FURPS+", "الفصل الثاني"],
    ["الجدول (2-3)", "جدول مؤشرات الجدوى التشغيلية والاقتصادية والتقنية والزمنية للمشروع", "الفصل الثاني"],
    ["الجدول (2-4)", "مصفوفة مواصفات حالات الاستخدام الرئيسية والفاعلين والوظائف البرمجية", "الفصل الثاني"],
    ["الجدول (2-5)", "توصيف تفصيلي لحالة استخدام جلسة التسميع المباشرة وفصل أخطاء الحفظ والتجويد", "الفصل الثاني"],
    ["الجدول (2-6)", "توصيف تفصيلي لحالة استخدام توليد خطط المراجعة التكيفية بالتكرار المتباعد", "الفصل الثاني"],
    ["الجدول (2-7)", "توصيف تفصيلي لحالة استخدام محرك الإنذار المبكر وتوليد التنبيهات اللحظية", "الفصل الثاني"],
    ["الجدول (2-8)", "مصفوفة تكامل المكدس البرمجي والأطر التقنية للمنصة (Next.js, TypeScript, Tailwind)", "الفصل الثاني"],
    ["الجدول (2-9)", "مصفوفة المتطلبات المادية وبنية الخوادم السحابية والأجهزة اللوحية الميدانية", "الفصل الثاني"],
    ["الجدول (3-1)", "مصفوفة مواصفات المدخلات وقواعد التحقق البرمجية الصارمة (Input Specs & Validation)", "الفصل الثالث"],
    ["الجدول (3-2)", "مصفوفة مخرجات وتقارير النظام وقنوات التوزيع الرقمي (Output Specs & Delivery)", "الفصل الثالث"],
    ["الجدول (3-3)", "مصفوفة واجهات برمجة التطبيقات ونقاط النهاية وصلاحيات الوصول (API Routes Matrix)", "الفصل الثالث"],
    ["الجدول (3-4)", "قاموس بيانات كيان المستخدمين وحسابات الوصول والصلاحيات (Users Table)", "الفصل الثالث"],
    ["الجدول (3-5)", "قاموس بيانات كيان الطلاب والملف الأكاديمي وسجل الإتقان (Students Table)", "الفصل الثالث"],
    ["الجدول (3-6)", "قاموس بيانات كيان الحلقات القرآنية والشعب والمشرفين (Halaqat Table)", "الفصل الثالث"],
    ["الجدول (3-7)", "قاموس بيانات كيان جلسات التسميع والتقييم اللحظي الذكي (Recitation Sessions Table)", "الفصل الثالث"],
    ["الجدول (3-8)", "قاموس بيانات كيان سجل الحضور والغياب والانضباط اليومي (Attendance Table)", "الفصل الثالث"],
    ["الجدول (3-9)", "قاموس بيانات كيان الخطط الفردية ومسارات الحفظ والمراجعة (Memorization Plans Table)", "الفصل الثالث"],
    ["الجدول (3-10)", "قاموس بيانات كيان التنبيهات ونظام الإنذار المبكر للتعثر (Alerts Notifications Table)", "الفصل الثالث"],
    ["الجدول (3-11)", "قاموس بيانات كيان الرسوم والاشتراكات والمعاملات المالية (Financial Transactions Table)", "الفصل الثالث"],
    ["الجدول (3-12)", "مصفوفة حالات الاختبار البرمجية الشاملة للتحقق والأمان (Test Cases: TC-01 إلى TC-10)", "الفصل الثالث"],
    ["الجدول (4-1)", "مصفوفة التحقق والتقييم المقارن بين أهداف الفصل الأول والمخرجات المنجزة فعلياً", "الفصل الرابع"],
    ["الجدول (4-2)", "التصنيف المعياري الثنائي لأخطاء التلاوة المعتمد في منصة بيان الذكية", "الفصل الرابع"],
    ["الجدول (4-3)", "خوارزميات وقواعد رصد مستويات الإنذار المبكر ومؤشرات التعثر الدراسي", "الفصل الرابع"],
    ["الجدول (4-4)", "التحليل المقارن للعبء الزمني للإجراءات اليومية لحلقة التحفيظ (قبل وبعد المنصة)", "الفصل الرابع"],
    ["الجدول (م1-1)", "قاموس بيانات كيان المستخدمين الموسع (Users Master Schema)", "الملحق (1)"],
    ["الجدول (م1-2)", "قاموس بيانات كيان الطلاب وسجل الإتقان الأكاديمي (Students Master Schema)", "الملحق (1)"],
    ["الجدول (م1-3)", "قاموس بيانات كيان جلسات التسميع اليومية (Sessions Master Schema)", "الملحق (1)"],
    ["الجدول (م1-4)", "قاموس بيانات كيان سجل أخطاء التلاوة التخصصي (Recitation Errors Schema)", "الملحق (1)"],
    ["الجدول (م1-5)", "قاموس بيانات كيان سجل الإنذار المبكر والتعثر (Early Warnings Schema)", "الملحق (1)"],
    ["الجدول (م1-6)", "قاموس بيانات كيان المعاملات والرسوم المالية (Financial Transactions Schema)", "الملحق (1)"],
    ["الجدول (م2-1)", "مسرد المصطلحات التقنية والمعلوماتية (Technical Glossary)", "الملحق (2)"],
    ["الجدول (م2-2)", "مسرد المصطلحات القرآنية والتجويدية والشرعية (Quranic Glossary)", "الملحق (2)"],
    ["الجدول (م3-1)", "الفهرس الموحد للأشكال والجداول في كامل تقرير المشروع وملاحقه", "الملحق (3)"]
]
create_styled_table(tbl_headers, tbl_rows, col_widths=[1.2, 4.0, 1.0], first_col_center=True, font_size=9.5)

master_doc.add_page_break()

# --- 3.8 Master List of Acronyms ---
add_h1("قائمة الرموز والمصطلحات المستخدمة (List of Acronyms)")
sym_headers = ["الرمز المختصر", "المعنى باللغة الإنجليزية (English Term)", "المدلول العلمي والوظيفي باللغة العربية"]
sym_rows = [
    ["CIS", "Computer Information Systems", "أنظمة المعلومات الحاسوبية (تخصص الدراسة الأكاديمية)"],
    ["SDLC", "Software Development Life Cycle", "دورة حياة تطوير البرمجيات ونظم المعلومات"],
    ["UML", "Unified Modeling Language", "لغة النمذجة الموحدة لتوصيف وتصميم الأنظمة البرمجية"],
    ["RBAC", "Role-Based Access Control", "نموذج التحكم في الوصول القائم على الأدوار والصلاحيات"],
    ["API", "Application Programming Interface", "واجهة برمجة التطبيقات لتبادل البيانات الرقمية الآمنة"],
    ["UI / UX", "User Interface / User Experience", "تصميم واجهة المستخدم وتجربة المستخدم التفاعلية"],
    ["SRS", "Software Requirements Specification", "وثيقة مواصفات متطلبات النظام البرمجية القياسية"],
    ["ERD", "Entity Relationship Diagram", "مخطط علاقات الكيانات لتصميم قواعد البيانات الشاملة"],
    ["FURPS+", "Functionality, Usability, Reliability, Performance, Supportability", "نموذج الجودة القياسي لتصنيف وهندسة المتطلبات البرمجية"],
    ["Next.js", "React-based Full-Stack Web Framework", "إطار عمل ويب متكامل حديث يدعم المعالجة السحابية المزدوجة"],
    ["TypeScript", "Typed Superset of JavaScript", "لغة برمجية توفر الأمان النوعي الصارم للشفرات أثناء التطوير"],
    ["Tailwind CSS", "Utility-First Modern CSS Framework", "إطار عمل تصميم وتنسيق واجهات المستخدم السريعة والمتجاوبة"],
    ["STT", "Speech-to-Text", "تحويل الكلام الصوتي المرتل إلى نص مكتوب بالذكاء الاصطناعي"],
    ["QASR", "Quranic Automatic Speech Recognition", "محرك التعرف الصوتي الآلي المخصص للتلاوة وأحكام التجويد"],
    ["AI", "Artificial Intelligence", "تقنيات وأنظمة الذكاء الاصطناعي والخوارزميات الإدراكية"],
    ["CRUD", "Create, Read, Update, Delete", "العمليات الأساسية الأربع لإدارة ومعالجة البيانات المخزنة"],
    ["JWT", "JSON Web Token", "معيار أمني مفتوح لتبادل رموز المصادقة والتحقق الرقمية المشفرة"],
    ["RTL", "Right-to-Left Layout Support", "دعم الاتجاه الأصيل للواجهات والنصوص من اليمين إلى اليسار"],
    ["KPI", "Key Performance Indicator", "مؤشر الأداء الرئيسي لقياس جودة وإنتاجية الحلقات والمحفظين"],
    ["SaaS", "Software as a Service", "نموذج تقديم وتشغيل البرمجيات كخدمة سحابية مركزية"],
    ["PWA", "Progressive Web Application", "تطبيقات الويب التقدمية الداعمة للتثبيت والعمل دون اتصال بالشبكة"],
    ["EWE", "Early Warning Engine", "محرك الإنذار المبكر الذكي لرصد التعثر والتراجع الدراسي والتسرب"],
    ["VAD", "Voice Activity Detection", "خوارزمية الكشف عن النشاط الصوتي وتمييز الوقف والترتيل القرآني"],
    ["DTW", "Dynamic Time Warping", "خوارزمية مواءمة وتطابق الإشارات الصوتية مع النص القرآني المعتمد"],
    ["TC", "Test Case", "حالة اختبار وفحص برمجي للتحقق من صحة وموثوقية مخرجات النظام"]
]
create_styled_table(sym_headers, sym_rows, col_widths=[1.1, 2.5, 2.6], first_col_center=True, font_size=9.5)

master_doc.add_page_break()

# =============================================================
# 4. APPEND CHAPTER 1 BODY
# =============================================================
print("Processing Chapter 1...")
ch1_doc = get_doc("الاول")
ch1_elements = list(ch1_doc.element.body.iterchildren())

# Chapter 1 body runs from index 73 (الفصل الأول) up to index 201 (خلاصة الفصل الأول)
ch1_start = 73
ch1_end = 201

for idx in range(ch1_start, ch1_end + 1):
    elem = ch1_elements[idx]
    copy_element_with_images(ch1_doc, elem, master_doc)

master_doc.add_page_break()
print("Chapter 1 appended successfully.")

# =============================================================
# 5. APPEND CHAPTER 2 BODY
# =============================================================
print("Processing Chapter 2...")
ch2_doc = get_doc("الثاني")
ch2_elements = list(ch2_doc.element.body.iterchildren())

# Chapter 2 body runs from index 27 (الفصل الثاني) up to index 121 (خلاصة الفصل الثاني)
ch2_start = 27
ch2_end = 121

for idx in range(ch2_start, ch2_end + 1):
    elem = ch2_elements[idx]
    copy_element_with_images(ch2_doc, elem, master_doc)

master_doc.add_page_break()
print("Chapter 2 appended successfully.")

# =============================================================
# 6. APPEND CHAPTER 3 BODY
# =============================================================
print("Processing Chapter 3...")
ch3_doc = get_doc("الثالث")
ch3_elements = list(ch3_doc.element.body.iterchildren())

# Chapter 3 body runs from index 27 (الفصل الثالث) up to index 117 (خلاصة الفصل الثالث)
ch3_start = 27
ch3_end = 117

for idx in range(ch3_start, ch3_end + 1):
    elem = ch3_elements[idx]
    copy_element_with_images(ch3_doc, elem, master_doc)

master_doc.add_page_break()
print("Chapter 3 appended successfully.")

# =============================================================
# 7. APPEND CHAPTER 4 BODY, CONCLUSION, REFERENCES & APPENDICES
# =============================================================
print("Processing Chapter 4...")
ch4_doc = get_doc("الرابع")
ch4_elements = list(ch4_doc.element.body.iterchildren())

# Chapter 4 body runs from index 61 (الفصل الرابع) up to index 209 (End of Appendices)
ch4_start = 61
ch4_end = 209

for idx in range(ch4_start, ch4_end + 1):
    elem = ch4_elements[idx]
    copy_element_with_images(ch4_doc, elem, master_doc)

print("Chapter 4 appended successfully.")

# =============================================================
# 8. SAVE UNIFIED MASTER DOCUMENT & BACKUP
# =============================================================
print(f"Saving Master Document to {MASTER_OUTPUT}...")
master_doc.save(MASTER_OUTPUT)

print(f"Saving Backup Copy to {BACKUP_OUTPUT}...")
try:
    shutil.copyfile(MASTER_OUTPUT, BACKUP_OUTPUT)
    print("Backup copy saved successfully.")
except Exception as e:
    print(f"Note: Could not overwrite backup: {e}")

print("Master Graduation Project Build COMPLETED successfully!")
