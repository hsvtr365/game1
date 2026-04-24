# Week 02 Friday dialogue scripts

label t_fri:
    scene back_gallery_lobby
    show t normal shy
    t "주말에 시간이 있으면..."
    show t normal calm
    t "아니, 됐어. 네가 먼저 말할 줄 알았어."
    return

label y_fri:
    scene back_cinema_001
    show y shirt_white smirk
    y "이번 주말은 사람이 더 적은 곳이 좋겠어."
    show y shirt_white smile
    y "그럼 방해받을 일도 줄어들 테니까."
    return

label s_fri:
    scene cafe_002_day
    stop music fadeout 1.0
    show s white_shirt1 bright
    s "금요일까지 왔네. 이번 주도 수고했어."
    show s white_shirt1 smile
    s "주말에 좋은 선택을 하면 좋겠다."
    return
