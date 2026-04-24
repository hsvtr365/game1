# Week 02 Monday dialogue scripts

label t_mon:
    scene black with fade
    play music "audio/week02_theme.ogg" fadeout 1.0 fadein 1.0
    pause 0.4
    scene back_corridor_01 with dissolve
    show t normal serious at center
    t "2주차가 시작됐다는 걸 모르는 척하긴 어렵겠네."
    show t normal calm with dissolve
    t "이번 주는 지난번보다 조금 더 정확히 움직여."
    return

label y_mon:
    scene cafe_001 with dissolve
    play sound "audio/message_pop.ogg"
    show y shirt_white smile at center
    y "월요일 아침부터 네 일정이 바뀐 것 같더라."
    show y shirt_white calm
    y "괜찮아. 나는 그런 변화도 잘 기억해."
    return

label s_mon:
    scene park_green_001
    show s white_shirt1 bright at center
    s "새 주가 시작됐으니까 다시 힘내자."
    hide s with dissolve
    pause
    show s white_shirt1 smile
    s "방금은 그냥 연습이야. 다시 인사할게."
    return
