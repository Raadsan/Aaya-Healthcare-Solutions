import '../models/user_model.dart';

abstract class AuthRemoteService {
  Future<UserModel> login(String email, String password);
}
