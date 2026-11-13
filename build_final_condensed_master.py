# -*- coding: utf-8 -*-
"""
Final Condensed Master Graduation Project Document Builder
File: مشروع التخرج.docx
Project: Bayan Smart Quran Center Platform (منصة «بَيَان» الذكية)
Academic Program: Computer Information Systems (CIS) - Al-Quds Open University
Supervisor: Prof. Dr. Qasem Zarandah
Students: Younis Zakaria Salha & Mohannad Rouhi Al-Talouli
Academic Year: 2026 CE / 1447 AH

Key Reductions:
1. Removed 100% redundant appendices (Appendices 1, 2, 3) which duplicated Chapter 3 Data Dictionaries, Front Matter Acronyms, and Front Matter TOC/Lists (~20-25 pages saved).
2. Trimmed legacy textbook software engineering history (Waterfall, V-Model, Spiral, Kanban) in Chapter 1, focusing directly on Agile Scrum.
3. Updated Master Table of Contents and Master List of Tables (26 substantive tables instead of 38).
4. Retained 100% of all 29 technical and architectural diagrams + university logo (30 images total).
5. Strictly monochrome academic styling, Simplified Arabic font, A4 with 1.3" right gutter margin, empty header, centered PAGE footer.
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

def get_doc(name_part):
    for f in os.listdir(nazari_dir):
        if name_part in f and f.endswith(".docx") and not f.startswith("~$"):
            return docx.Document(os.path.join(nazari_dir, f))
    raise FileNotFoundError(f"Could not find doc containing '{name_part}' in {nazari_dir}")

master_doc = docx.Document()

# -------------------------------------------------------------
# 1. Page Setup: Exact University Standards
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

fldSimple = OxmlElement('w:fldSimple')
fldSimple.set(qn('w:instr'), 'PAGE')
p_foot._p.append(fldSimple)

for r in p_foot.runs:
    r.font.name = "Simplified Arabic"
    r.font.size = Pt(10)
    r.font.color.rgb = RGBColor(0, 0, 0)

# -------------------------------------------------------------
# 2. Typography & Table Styling Helpers
# -------------------------------------------------------------
def set_run_font(run, font_name="Simplified Arabic", size_pt=13.5, bold=False, color_rgb=(0, 0, 0)):
    run.font.name = font_name
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.color.rgb = RGBColor(*color_rgb)
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn('w:rFonts'))
    if rFonts is None:
        rFonts = OxmlElement('w:rFonts')
        rPr.append(rFonts)
    rFonts.set(qn('w:ascii'), font_name)
    rFonts.set(qn('w:hAnsi'), font_name)
    rFonts.set(qn('w:cs'), font_name)

def add_p(text, size=13.5, bold=False, align=WD_ALIGN_PARAGRAPH.RIGHT, space_before=3.0, space_after=3.0, line_spacing=1.15):
    p = master_doc.add_paragraph()
    p.alignment = align
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = line_spacing
    run = p.add_run(text)
    set_run_font(run, font_name="Simplified Arabic", size_pt=size, bold=bold)
    return p

def add_h1(text):
    p = master_doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(14.0)
    p.paragraph_format.space_after = Pt(10.0)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    set_run_font(run, font_name="Simplified Arabic", size_pt=18.0, bold=True)
    return p

def add_h2(text):
    p = master_doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p.paragraph_format.space_before = Pt(10.0)
    p.paragraph_format.space_after = Pt(6.0)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    set_run_font(run, font_name="Simplified Arabic", size_pt=15.0, bold=True)
    return p

def set_cell_background(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = tcPr.find(qn('w:shd'))
    if shd is not None:
        tcPr.remove(shd)
    shd_elem = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd_elem)

def set_table_borders(table):
    tblPr = table._tbl.tblPr
    existing_tblBorders = tblPr.find(qn('w:tblBorders'))
    if existing_tblBorders is not None:
        tblPr.remove(existing_tblBorders)
    borders_xml = f'''
    <w:tblBorders {nsdecls("w")}>
        <w:top w:val="single" w:sz="6" w:space="0" w:color="000000"/>
        <w:left w:val="single" w:sz="6" w:space="0" w:color="000000"/>
        <w:bottom w:val="single" w:sz="6" w:space="0" w:color="000000"/>
        <w:right w:val="single" w:sz="6" w:space="0" w:color="000000"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="000000"/>
        <w:insideV w:val="single" w:sz="4" w:space="0" w:color="000000"/>
    </w:tblBorders>
    '''
    tblPr.append(parse_xml(borders_xml))

def create_styled_table(headers, rows_data, col_widths=None, first_col_center=True, font_size=10.0):
    table = master_doc.add_table(rows=len(rows_data) + 1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table)

    # Header Row (Pure Black background, bold white text)
    hdr_row = table.rows[0]
    hdr_tr = hdr_row._tr.get_or_add_trPr()
    hdr_tr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))
    hdr_tr.append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))

    for idx, heading in enumerate(headers):
        cell = hdr_row.cells[idx]
        set_cell_background(cell, "000000")
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(3.0)
        p.paragraph_format.space_after = Pt(3.0)
        run = p.add_run(heading)
        set_run_font(run, font_name="Simplified Arabic", size_pt=font_size, bold=True, color_rgb=(255, 255, 255))

    # Data Rows (Alternating Shading #F9F9F9 and #FFFFFF)
    for r_idx, row_vals in enumerate(rows_data):
        row = table.rows[r_idx + 1]
        trPr = row._tr.get_or_add_trPr()
        trPr.append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
        shading = "F9F9F9" if r_idx % 2 == 1 else "FFFFFF"

        for c_idx, val in enumerate(row_vals):
            cell = row.cells[c_idx]
            set_cell_background(cell, shading)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            if c_idx == 0 and first_col_center:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            p.paragraph_format.space_before = Pt(2.5)
            p.paragraph_format.space_after = Pt(2.5)
            p.paragraph_format.line_spacing = 1.15
            run = p.add_run(str(val))
            set_run_font(run, font_name="Simplified Arabic", size_pt=font_size, bold=(c_idx == 0 and first_col_center))

    if col_widths:
        for row in table.rows:
            for idx, width in enumerate(col_widths):
                row.cells[idx].width = Inches(width)

    p_space = master_doc.add_paragraph()
    p_space.paragraph_format.space_before = Pt(2.0)
    p_space.paragraph_format.space_after = Pt(4.0)
    return table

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

print("Starting Condensed Unified Master Document Build...")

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
add_p("الحمد لله الذي بنعمته تتم الصالحات، وبتوفيقه تتحقق الغايات، والصلاة والسلام على نبينا محمد خير البريات، وعلى آله وصحبه أجمعين.", size=14.0, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=8.0, space_after=6.0)
add_p("نتقدم بجزيل الشكر وعظيم الامتنان وعاطر التقدير إلى أستاذنا الفاضل والمشرف الأكاديمي القدير: الأستاذ الدكتور قاسم زرندح، الذي تفضل بالإشراف على هذا المشروع، فكان نعم الموجّه والمرشد، ولم يبخل علينا بوقته وجهده الثمين وعلمه الغزير وتوجيهاته الأكاديمية السديدة التي أنارت مسار هذا البحث حتى خرج بهذه الصورة المتكاملة الرصينة.", size=14.0, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=4.0, space_after=6.0)
add_p("كما نتوجه بأسمى عبارات التقدير والاحترام إلى عمادة كلية التكنولوجيا والعلوم التطبيقية، وإلى أعضاء الهيئة التدريسية الأفاضل في قسم أنظمة المعلومات الحاسوبية (CIS) بجامعة القدس المفتوحة، على ما قدموه لنا طيلة سنوات دراستنا الجامعية من علم نافع ورعاية مخلصة.", size=14.0, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=4.0, space_after=6.0)
add_p("ونخص بالشكر أيضاً كافة مدراء ومحفظي ومشرفي مراكز تحفيظ القرآن الكريم وأولياء الأمور الكرام في قطاع غزة، الذين تعاونوا معنا بصدق وإخلاص خلال مرحلة المقابلات الميدانية والملاحظة المباشرة وجمع البيانات وتجربة النظام.", size=14.0, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=4.0, space_after=15.0)

master_doc.add_page_break()

# --- 3.5 Master Table of Contents (Condensed: Ends with References, No Duplicate Appendices) ---
add_h1("فهرس المحتويات العام (Master Table of Contents)")
master_toc_headers = ["الموضوع / الفصل / المبحث الأكاديمي", "الصفحة"]
master_toc_rows = [
    ["الآيات القرآنية والإقرار والتفويض", "أ"],
    ["الخلاصة الشاملة للمشروع باللغة العربية (Executive Summary)", "ب"],
    ["الخلاصة التنفيذية باللغة الإنجليزية (Abstract)", "ج"],
    ["الإهداء وشكر وتقدير", "د"],
    ["فهرس المحتويات العام للمشروع", "هـ"],
    ["قائمة الأشكال التوضيحية والهندسية (29 شكلاً)", "و"],
    ["قائمة الجداول الأكاديمية والتحليلية (29 جدولاً)", "ز"],
    ["قائمة الرموز والمصطلحات المستخدمة (List of Acronyms)", "ح"],
    ["الفصل الأول: الإطار العام والدراسة الاستكشافية للمشروع", "1"],
    ["1.1 مفهوم النظام وفلسفة العمل (System Concept)", "2"],
    ["1.2 أهداف المشروع التفصيلية والتشغيلية (Project Objectives)", "5"],
    ["1.3 أهمية المشروع والقيمة المضافة (Significance of the Project)", "8"],
    ["1.4 مشكلة الدراسة والفجوات الهيكلية (Problem Statement)", "11"],
    ["1.5 منهجية التطوير المعتمدة: إطار العمل الرشيق (Agile Scrum SDLC)", "15"],
    ["1.6 أدوات جمع البيانات والتحليل الميداني المقارن (Data Collection & Field Analysis)", "18"],
    ["الفصل الثاني: تحليل وتحديد متطلبات النظام والنمذجة الهندسية", "26"],
    ["2.1 توصيف أصحاب المصلحة ونموذج الصلاحيات (Stakeholders & RBAC)", "27"],
    ["2.2 هندسة المتطلبات الشاملة وفق نموذج الجودة العالمي (FURPS+)", "30"],
    ["2.3 دراسة الجدوى المتعددة الأبعاد (Feasibility Study)", "34"],
    ["2.4 الجدول الزمني للمشروع وتوزيع المهام (Gantt Chart)", "38"],
    ["2.5 النمذجة الهندسية بلغة النمذجة الموحدة (UML Modeling - 15 مخططاً)", "40"],
    ["2.6 بيئة التطوير والمكدس البرمجي المعتمد (Tech Stack & Environment)", "52"],
    ["الفصل الثالث: التصميم المعماري، واجهات المستخدم، وقواعد البيانات", "56"],
    ["3.1 المعايير الهندسية لتصميم واجهات وتجربة المستخدم (UI/UX Architecture)", "57"],
    ["3.2 مصفوفات مواصفات المدخلات والمخرجات وقواعد التحقق (I/O Specifications)", "60"],
    ["3.3 النماذج التفاعلية وواجهات الشاشات الرئيسية (System Wireframes & Mockups)", "64"],
    ["3.4 المعمارية الهيكلية متعددة المستويات (Multi-Tier Architecture)", "69"],
    ["3.5 التصميم المنطقي والفيزيائي لقواعد البيانات (Database ERD & Data Dictionary)", "73"],
    ["3.6 استراتيجية الاختبار وضمان الجودة البرمجية (Testing Strategy & Test Cases)", "84"],
    ["الفصل الرابع: النتائج الميدانية، التوصيات، والمعمارية المستقبلية", "90"],
    ["4.1 النتائج والنتائج الميدانية للتحول الرقمي (Results & Findings)", "91"],
    ["4.2 التوصيات التشغيلية والأكاديمية للمراكز القرآنية (Recommendations)", "98"],
    ["4.3 المعمارية المستقبلية لمحرك الذكاء الاصطناعي الصوتي (Future AI STT Roadmap)", "101"],
    ["4.4 الخاتمة العامة للمشروع (Grand Conclusion)", "105"],
    ["4.5 قائمة المصادر والمراجع الأكاديمية (References - 25 مرجعاً)", "108"]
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

# --- 3.7 Master List of Tables (29 Substantive Tables: Duplicate Appendix Tables Omitted) ---
add_h1("قائمة الجداول الأكاديمية والتحليلية لكامل المشروع (29 جدولاً)")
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
    ["الجدول (4-4)", "التحليل المقارن للعبء الزمني للإجراءات اليومية لحلقة التحفيظ (قبل وبعد المنصة)", "الفصل الرابع"]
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
# 4. APPEND CHAPTER 1 BODY (CONDENSED: TRIMS TEXTBOOK SDLC FILLER)
# =============================================================
print("Processing Chapter 1...")
ch1_doc = get_doc("الاول")
ch1_elements = list(ch1_doc.element.body.iterchildren())

# Chapter 1 body: from index 73 to 184 (before references).
# Skip elements [111, 112, 113, 114, 115, 116] which contain textbook descriptions of Waterfall, V-Model, Spiral, Kanban.
ch1_skip_indices = {111, 112, 113, 114, 115, 116}

for idx in range(73, 185):
    if idx in ch1_skip_indices:
        continue
    elem = ch1_elements[idx]
    copy_element_with_images(ch1_doc, elem, master_doc)

master_doc.add_page_break()
print("Chapter 1 appended successfully.")

# =============================================================
# 5. APPEND CHAPTER 2 BODY (ALL 15 UML DIAGRAMS & CORE SECTIONS)
# =============================================================
print("Processing Chapter 2...")
ch2_doc = get_doc("الثاني")
ch2_elements = list(ch2_doc.element.body.iterchildren())

# Chapter 2 body runs from index 27 (الفصل الثاني) up to index 121 (خلاصة الفصل الثاني)
for idx in range(27, 122):
    elem = ch2_elements[idx]
    copy_element_with_images(ch2_doc, elem, master_doc)

master_doc.add_page_break()
print("Chapter 2 appended successfully.")

# =============================================================
# 6. APPEND CHAPTER 3 BODY (ARCHITECTURE, MOCKUPS, ERD, DATA DICTIONARIES, QA)
# =============================================================
print("Processing Chapter 3...")
ch3_doc = get_doc("الثالث")
ch3_elements = list(ch3_doc.element.body.iterchildren())

# Chapter 3 body runs from index 27 (الفصل الثالث) up to index 117 (خلاصة الفصل الثالث)
for idx in range(27, 118):
    elem = ch3_elements[idx]
    copy_element_with_images(ch3_doc, elem, master_doc)

master_doc.add_page_break()
print("Chapter 3 appended successfully.")

# =============================================================
# 7. APPEND CHAPTER 4 BODY, GRAND CONCLUSION & MASTER REFERENCES (NO APPENDICES)
# =============================================================
print("Processing Chapter 4...")
ch4_doc = get_doc("الرابع")
ch4_elements = list(ch4_doc.element.body.iterchildren())

# Chapter 4 body runs from index 61 (الفصل الرابع) up to index 170 (End of Master References).
# Elements 171 to 209 (Appendices 1, 2, 3 and appendix headers) are omitted to remove duplicate tables and filler.
for idx in range(61, 171):
    elem = ch4_elements[idx]
    copy_element_with_images(ch4_doc, elem, master_doc)

print("Chapter 4, Grand Conclusion, and Master References appended successfully.")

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

print("Condensed Master Graduation Project Build COMPLETED successfully!")
