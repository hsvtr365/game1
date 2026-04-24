# Week 02 Wednesday dialogue scripts

label t_wed:
    scene computerroom_001
    show t normal serious
    t "자료 정리는 끝냈어. 네가 늦을 것 같아서."
    show t normal shy
    t "고맙다는 말은 됐어."
    return

label y_wed:
    scene back_corridor_01 with fade
    show y shirt_white frown
    y "점심에 누구랑 있었는지 물어봐도 돼?"
    show y shirt_white calm
    y "그냥 궁금해서. 정말로."
    return

label s_wed:
    scene back_room_full_of_luggage_01
    show s white_shirt1 sad
    s "이번 주는 조금 더 솔직해져도 될까?"
    show s white_shirt1 smile
    s "괜찮아. 천천히 말할게."
    return
