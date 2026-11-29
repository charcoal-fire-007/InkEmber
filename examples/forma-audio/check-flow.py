"""Exercise the RP/1 reference model. This does not run Axure's browser runtime."""
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ENGINE = ROOT / 'engine'
sys.path.insert(0, str(ENGINE / 'scripts'))
from rp_language import ReferenceRuntime, compile_language
from rp_dsl import dsl_to_spec


def runtime(source):
    return ReferenceRuntime(compile_language(dsl_to_spec(source.read_text(encoding='utf-8'))))


def widget(rt, label):
    return rt.resolve_trigger_name(label)


def check_shop():
    rt = runtime(HERE / 'product.rp1')
    state = lambda: rt.snapshot()
    def click(label):
        assert rt.trigger(label), label

    def text(label):
        return state()['widgets'][widget(rt, label)]['text']

    def visible(label):
        return rt.is_operable(widget(rt, label))

    def art(expected):
        assert state()['panels'][widget(rt, 'gallery')] == expected

    art('berry')
    assert not visible('close_bag')
    click('open_bag')
    assert visible('continue_empty') and not visible('remove')
    click('continue_empty')
    click('choose_stone')
    art('stone')
    assert '雾砂白' in text('finish_heading') and visible('stock_wait')
    assert visible('unavailable') and not visible('add') and not rt.trigger('add')
    click('angle_detail')
    art('detail')
    click('angle_full')
    art('stone')
    click('tab_shipping')
    assert visible('return_note') and not visible('battery')
    click('tab_specs')
    assert not visible('return_note') and visible('battery')
    click('choose_berry')
    art('berry')
    click('add')
    assert visible('close_bag') and '1' in text('open_bag') and '2699' in text('subtotal')
    click('increase')
    assert '5398' in text('subtotal')
    click('increase')
    assert visible('limit_note') and not visible('increase') and not rt.trigger('increase')
    assert '8097' in text('subtotal')
    click('dismiss')
    assert not visible('close_bag') and '3' in text('open_bag')
    click('add')
    assert '3' == text('bag_qty')
    click('decrease')
    assert '2' == text('bag_qty')
    click('remove')
    assert '0' in text('open_bag') and visible('continue_empty')
    click('close_bag')
    assert not visible('close_bag')


def check_rows():
    rt = runtime(ROOT / 'tests/fixtures/rp11-row-visibility.rp1')
    def rows(expected):
        snap = rt.snapshot()
        dataset = snap['repeaters'][widget(rt, 'queue')]
        assert [(row['id'], row['status']) for row in dataset] == expected
        for i, (_, status) in enumerate(expected):
            widgets = snap['rowWidgets']['queue'][str(i)]
            assert widgets['badge_new']['visible'] == (status == 'new')
            assert widgets['badge_closed']['visible'] == (status == 'closed')
            assert not widgets['private']['visible']

    before = [('TK-01', 'new'), ('TK-02', 'closed'), ('TK-03', 'new')]
    rows(before)
    for _ in range(5):
        rt.trigger('closed')
        rows([('TK-02', 'closed')])
        rt.trigger('all')
        rows(before)
    rt.trigger('resolve')
    rows([('TK-01', 'closed'), ('TK-02', 'closed'), ('TK-03', 'new')])


if __name__ == '__main__':
    check_shop()
    check_rows()
    print('RP/1 reference model: product gallery, sold-out, shopping bag, and repeater filtering/update passed.')
