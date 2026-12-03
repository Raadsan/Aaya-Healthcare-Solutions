import '../../domain/entities/user_entity.dart';
import '../../domain/repositories/auth_repository.dart';
import '../services/auth_remote_service.dart';

class AuthRepositoryImpl implements AuthRepository {
  final AuthRemoteService remoteService;

  AuthRepositoryImpl({required this.remoteService});

  @override
  Future<UserEntity> login(String email, String password) async {
    return await remoteService.login(email, password);
  }

  @override
  Future<void> logout() async {
    // Clear session, local caches, and tokens
  }
}
